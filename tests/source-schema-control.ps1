#requires -Version 7.4
# Q07.05. Independent check of the published two-property example, not Ajv.
$ErrorActionPreference = 'Stop'
$spec = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $PSScriptRoot '../specs/source-validation.md')
$blocks = [regex]::Matches($spec, '(?ms)^```json\r?\n(.*?)\r?\n```')
if ($blocks.Count -ne 1) { throw 'Expected one JSON Schema example' }
$schema = $blocks[0].Groups[1].Value
$draft = 'https://json-schema.org/draft/2020-12/schema'
if (($schema | ConvertFrom-Json).'$schema' -ne $draft) { throw 'Check the draft before continuing' }

function Assert-SourceSchemaResult {
    param([string]$Json, [bool]$Expected, [string]$Definition = $schema)
    $actual = Test-Json -Json $Json -Schema $Definition -ErrorAction SilentlyContinue
    if ($actual -isnot [bool] -or $actual -ne $Expected) { throw "Expected $Expected for a schema probe" }
}

# A draft-sensitive control: items:false must allow the one prefix item only.
$prefix = '{"$schema":"https://json-schema.org/draft/2020-12/schema","type":"array","prefixItems":[{"const":1}],"items":false}'
Assert-SourceSchemaResult '[1]' $true $prefix
Assert-SourceSchemaResult '[2]' $false $prefix
Assert-SourceSchemaResult '[1,2]' $false $prefix

$extract = @'
import {readFileSync} from 'node:fs';
import {extractBaseline} from './scripts/baseline-data.mjs';
const source=extractBaseline(readFileSync('site/index.html','utf8'));
const keys=['ROUTES','TRADE_ROUTES','CULTURE_ROUTES','MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'];
const rows=['','TW_','EN_','RU_'].flatMap(prefix=>keys.flatMap(key=>source[prefix+key].value));
if (rows.length !== 1023 || rows[28].id !== 'vitkevich_1837') throw Error('Source changed');
const shifted=structuredClone(rows[28]);
[shifted.ref_urls[0],shifted.ref_urls[1]]=[shifted.ref_urls[1],shifted.ref_urls[0]];
if (!shifted.ref_urls[0] || shifted.ref_urls[1]!==null) throw Error('Expected a shifted link');
// Pass ASCII over the native process pipe even on legacy Windows code pages.
for (const value of [rows,shifted]) console.log(Buffer.from(JSON.stringify(value),'utf8').toString('base64'));
'@
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $encoded = @(node --input-type=module -e $extract)
    $samples = @(foreach ($line in $encoded) {
        [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($line))
    })
    if ($LASTEXITCODE -ne 0 -or $samples.Count -ne 2) { throw 'Local fixture extraction failed' }
} finally { Pop-Location }
$collection = '{"$schema":"' + $draft + '","type":"array","minItems":1023,"maxItems":1023,"items":' + $schema + '}'
Assert-SourceSchemaResult $samples[0] $true $collection
Assert-SourceSchemaResult $samples[1] $true
foreach ($value in '{}','{"ref_urls":[]}','{"ref_urls":[null]}','{"references":["a"],"ref_urls":[null,null]}') {
    Assert-SourceSchemaResult $value $true
}
foreach ($value in 'null','[]','{"references":null}','{"ref_urls":null}','{"ref_urls":"x"}',
    '{"references":["a",null]}','{"references":[false],"ref_urls":[null,23,{}]}') {
    Assert-SourceSchemaResult $value $false
}
Write-Output "PowerShell $($PSVersionTable.PSVersion) Test-Json: 1023 rows, 4 allowed and 7 rejected controls."
Write-Output 'The shifted link also passed structure validation. Verify source positions independently.'
