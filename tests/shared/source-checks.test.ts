import { relative, resolve } from 'node:path';
import ts from 'typescript';
import { expect, it } from 'vitest';

const root = process.cwd();
const pathOf = (file: ts.SourceFile) => relative(root, file.fileName).replaceAll('\\', '/');

// 只按表达式的值判断。类型断言不会改变浏览器收到的字符串。
function staticText(expr: ts.Expression, checker: ts.TypeChecker, depth = 0): string | undefined {
  if (depth > 16) return;
  const read = (value: ts.Expression) => staticText(value, checker, depth + 1);
  if (ts.isStringLiteralLike(expr)) return expr.text;
  if (ts.isParenthesizedExpression(expr) || ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr)
    || ts.isNonNullExpression(expr) || ts.isTypeAssertionExpression(expr)) return read(expr.expression);
  if (ts.isIdentifier(expr) || ts.isPropertyAccessExpression(expr)) {
    const symbol = checker.getSymbolAtLocation(expr);
    if (!symbol) return;
    const decl = (symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol).valueDeclaration;
    if (decl && ts.isVariableDeclaration(decl) && ts.isIdentifier(decl.name) && decl.initializer
      && ts.isVariableDeclarationList(decl.parent) && (decl.parent.flags & ts.NodeFlags.Const)) return read(decl.initializer);
  }
  if (ts.isTemplateExpression(expr)) {
    let text = expr.head.text;
    for (const span of expr.templateSpans) {
      const part = read(span.expression);
      if (part === undefined) return;
      text += part + span.literal.text;
    }
    return text;
  }
  if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = read(expr.left);
    const right = read(expr.right);
    if (left !== undefined && right !== undefined) return left + right;
  }
}

// 展开参数时先确定参数位置。动态数组的内容交给人工核对。
function priorityArgument(call: ts.CallExpression) {
  let index = 0;
  for (const arg of call.arguments) {
    if (!ts.isSpreadElement(arg)) {
      if (index++ === 2) return arg;
      continue;
    }
    let items = arg.expression;
    while (ts.isParenthesizedExpression(items) || ts.isAsExpression(items)) items = items.expression;
    if (!ts.isArrayLiteralExpression(items)) return;
    for (const item of items.elements) {
      if (ts.isSpreadElement(item)) return;
      if (index++ === 2) return item;
    }
  }
}

function inspect(program: ts.Program) {
  const checker = program.getTypeChecker();
  const priorities: string[] = [];
  const exports = new Map<ts.Symbol, string>();
  const used = new Set<ts.Symbol>();
  for (const file of program.getSourceFiles()) {
    const path = pathOf(file);
    if (file.isDeclarationFile || /(^|\/)node_modules\//.test(path) || path.startsWith('../')) continue;
    const module = checker.getSymbolAtLocation(file);
    if (module && /^(src|shared|server)\//.test(path)) {
      for (const symbol of checker.getExportsOfModule(module)) {
        if (symbol.name === 'default' || (symbol.flags & ts.SymbolFlags.Alias) || !symbol.declarations?.some(d => d.getSourceFile() === file)) continue;
        exports.set(symbol, `${path}: ${symbol.name}`);
      }
    }

    function visit(node: ts.Node) {
      if (ts.isExportDeclaration(node) || ts.isImportDeclaration(node)) return;
      if (ts.isIdentifier(node)) {
        const symbol = ts.isShorthandPropertyAssignment(node.parent)
          ? checker.getShorthandAssignmentValueSymbol(node.parent) : checker.getSymbolAtLocation(node);
        if (symbol && !symbol.declarations?.some(d => d === node.parent)) {
          used.add(symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol);
        }
      }
      if (path.startsWith('src/') && ts.isCallExpression(node) && (node.arguments.length >= 3 || node.arguments.some(ts.isSpreadElement))) {
        const method = checker.getResolvedSignature(node)?.declaration;
        const priority = priorityArgument(node);
        if (method && ts.isMethodSignature(method) && method.name.getText() === 'setProperty'
          && ts.isInterfaceDeclaration(method.parent) && method.parent.name.text === 'CSSStyleDeclaration'
          && priority && staticText(priority, checker)?.toLowerCase() === 'important') {
          const { line, character } = file.getLineAndCharacterOfPosition(node.getStart());
          priorities.push(`${path}:${line + 1}:${character + 1}`);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  }
  return { priorities, unused: [...exports].filter(([symbol]) => !used.has(symbol)).map(([, name]) => name) };
}

it('检查自写样式优先级，提示项目内未见引用的具名导出', () => {
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, 'tsconfig.json'), { allowJs: true }, {
    ...ts.sys, onUnRecoverableConfigFileDiagnostic: d => { throw new Error(String(d.messageText)); },
  });
  if (!config || config.errors.length) throw new Error('无法读取 tsconfig.json');
  const result = inspect(ts.createProgram(config.fileNames, config.options));
  if (result.unused.length) console.warn(`请复核以下具名导出是否仍有用途\n${result.unused.join('\n')}`);
  expect(result.priorities, '请移除强制样式优先级').toEqual([]);
}, 30000);

it('区分样式接口和同名方法，识别导入别名与转出', () => {
  const files = new Map([
    ['src/sample.ts', `export const live = 1, orphan = 2, local = 3; export default local;`],
    ['src/barrel.ts', `export * from './sample';`],
    ['src/use.ts', `import { live as value } from './barrel';
const style = document.body.style;
const priority: string = 'IMPORTANT';
style.setProperty('color', 'red', priority);
style['setProperty']('color', 'red', \`important\`);
style?.setProperty('color', 'red', 'im' + 'portant');
style.setProperty('color', 'red', \`im\${'portant'}\`);
style.setProperty('color', 'red', ('im' + 'portant') satisfies string);
style.setProperty(...(['color', 'red', 'important'] as const));
style.setProperty('color', 'red', '' as 'important');
style.setProperty('color', 'red', '');
style.setProperty('color', 'red', undefined);
style.setProperty('color', 'red');
const other = { setProperty(...args: string[]) { return args; } };
other.setProperty('x', 'y', 'important');
console.log(value);`],
  ]);
  const options = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, types: [], moduleResolution: ts.ModuleResolutionKind.Bundler };
  const host = ts.createCompilerHost(options);
  const { readFile, fileExists } = host;
  const fixture = (name: string) => files.get(relative(root, name).replaceAll('\\', '/'));
  host.readFile = name => fixture(name) ?? readFile(name);
  host.fileExists = name => fixture(name) !== undefined || fileExists(name);
  const result = inspect(ts.createProgram([...files.keys()], options, host));
  expect(result.priorities).toEqual(['src/use.ts:4:1', 'src/use.ts:5:1', 'src/use.ts:6:1', 'src/use.ts:7:1', 'src/use.ts:8:1', 'src/use.ts:9:1']);
  expect(result.unused).toEqual(['src/sample.ts: orphan']);
});
