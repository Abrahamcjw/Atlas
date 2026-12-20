# 大博弈 · 导入预览和查询差异

[核查说明与处理条件](quality.md) · 原版 b67eb22 · 原型 da6ba24，简体平铺样表。D08 直接读取简体 JSON。

共 368 条检查记录。不同项目、语种和检查条件分别计算，同一来源可重复出现。不能据此推算史实错误数。

表内序号从 0 开始。无前缀为简体，TW、EN、RU 分别为繁体、英语、俄语。字典按键出现顺序，边界按 features 顺序，途经记录另看组内下标。空标识表示原件无该项。

| 检查项 | 记录数 |
|---|---:|
| [D01](#d01) 重复标识被拦截 | 5 |
| [D02](#d02) 起始日期精度下降 | 99 |
| [D03](#d03) 查询类别改变 | 3 |
| [D04](#d04) 未带入的途经记录组 | 117 |
| [D05](#d05) 由外部补入的边界 | 22 |
| [D06](#d06) 路线书目条数增加 | 73 |
| [D07](#d07) 网址配文变化 | 46 |
| [D08](#d08) 直接查询遗漏多地点事件的位置 | 3 |

## D01

重复标识被拦截

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| MARKERS | 64 | panjdeh_1885_mk | id | 原表有记录 | 重复标识，拦截 |
| MARKERS | 74 | st_petersburg_1907_mk | id | 原表有记录 | 重复标识，拦截 |
| PERIODIZATION_MARKERS | 11 | period_sergeev_1856 | id | 原表有记录 | 重复标识，拦截 |
| PERIODIZATION_MARKERS | 12 | period_sergeev_1856 | id | 原表有记录 | 重复标识，拦截 |
| PERIODIZATION_MARKERS | 16 | period_panjdeh_1885 | id | 原表有记录 | 重复标识，拦截 |

## D02

起始日期精度下降

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| MARKERS | 18 | lake_victoria_wood_1838 | date_start | 1838-02-19 | 1838 |
| MARKERS | 19 | simonich_mcneill_1838 | date_start | 1838-04 | 1838 |
| MARKERS | 20 | turkmenchay_1828 | date_start | 1828-02-10 | 1828 |
| MARKERS | 21 | griboyedov_killed | date_start | 1829-01-30 | 1829 |
| MARKERS | 22 | herat_siege_marker | date_start | 1837-11 | 1837 |
| MARKERS | 23 | ghazni_1839 | date_start | 1839-07-23 | 1839 |
| MARKERS | 24 | burnes_killed | date_start | 1841-11-02 | 1841 |
| MARKERS | 25 | gandamak_1842 | date_start | 1842-01-13 | 1842 |
| MARKERS | 26 | jalalabad_brydon | date_start | 1842-01-13 | 1842 |
| MARKERS | 27 | bukhara_execution | date_start | 1842-06 | 1842 |
| MARKERS | 28 | kabul_bazaar_burned | date_start | 1842-09 | 1842 |
| MARKERS | 29 | jalalabad_siege_mk | date_start | 1841-11-12 | 1841 |
| MARKERS | 30 | kalat_ghilzai_mk | date_start | 1841-11 | 1841 |
| MARKERS | 31 | istalif_mk | date_start | 1842-09-29 | 1842 |
| MARKERS | 32 | macnaghten_mk | date_start | 1841-12-23 | 1841 |
| MARKERS | 34 | tripartite_treaty_1838 | date_start | 1838-06-26 | 1838 |
| MARKERS | 35 | simla_manifesto_1838 | date_start | 1838-10-01 | 1838 |
| MARKERS | 36 | dost_mohammad_surrender_1840 | date_start | 1840-11 | 1840 |
| MARKERS | 39 | ak_mechet_1853_mk | date_start | 1853-07 | 1853 |
| MARKERS | 40 | malakoff_1855 | date_start | 1855-09-08 | 1855 |
| MARKERS | 41 | miani_1843 | date_start | 1843-02-17 | 1843 |
| MARKERS | 42 | sobraon_1846 | date_start | 1846-02-10 | 1846 |
| MARKERS | 43 | gujrat_1849 | date_start | 1849-02-21 | 1849 |
| MARKERS | 45 | ak_mechet_fort | date_start | 1853-07-27 | 1853 |
| MARKERS | 47 | sevastopol_1855 | date_start | 1854-10 | 1854 |
| MARKERS | 48 | paris_1856 | date_start | 1856-03-30 | 1856 |
| MARKERS | 49 | dubba_mk | date_start | 1843-03-24 | 1843 |
| MARKERS | 50 | mudki_mk | date_start | 1845-12-18 | 1845 |
| MARKERS | 51 | ferozeshah_mk | date_start | 1845-12-21 | 1845 |
| MARKERS | 52 | aliwal_mk | date_start | 1846-01-28 | 1846 |
| MARKERS | 54 | aulie_ata_1864 | date_start | 1864-06-04 | 1864 |
| MARKERS | 55 | tashkent_1865_mk | date_start | 1865-06-17 | 1865 |
| MARKERS | 56 | samarkand_1868_mk | date_start | 1868-05 | 1868 |
| MARKERS | 57 | khiva_1873_mk | date_start | 1873-06-10 | 1873 |
| MARKERS | 58 | kokand_1876_mk | date_start | 1876-02-19 | 1876 |
| MARKERS | 59 | maiwand_1880_mk | date_start | 1880-07-27 | 1880 |
| MARKERS | 60 | kandahar_1880_mk | date_start | 1880-09-01 | 1880 |
| MARKERS | 61 | geok_tepe_1881_mk | date_start | 1881-01-12 | 1881 |
| MARKERS | 62 | panjdeh_1885_mk | date_start | 1885-03-30 | 1885 |
| MARKERS | 65 | durand_kabul_1893_mk | date_start | 1893-11-12 | 1893 |
| MARKERS | 66 | chitral_fort_1895_mk | date_start | 1895-03-03 | 1895 |
| MARKERS | 67 | bozai_gumbaz_1891_mk | date_start | 1891-07 | 1891 |
| MARKERS | 68 | lhasa_1904_mk | date_start | 1904-08-03 | 1904 |
| MARKERS | 70 | guru_massacre_1904_mk | date_start | 1904-03-31 | 1904 |
| MARKERS | 71 | st_petersburg_1907_mk | date_start | 1907-08-31 | 1907 |
| MARKERS | 72 | merv_1884_mk | date_start | 1884-03 | 1884 |
| MARKERS | 73 | malakand_1897_mk | date_start | 1897-07-26 | 1897 |
| MARKERS | 75 | tehran_majlis_1908_mk | date_start | 1908-06-23 | 1908 |
| MARKERS | 76 | tabriz_resistance_1908_mk | date_start | 1908-10-01 | 1908 |
| MARKERS | 77 | masjed_soleyman_1908_mk | date_start | 1908-05-26 | 1908 |
| MARKERS | 78 | istanbul_1908_mk | date_start | 1908-07-01 | 1908 |
| MARKERS | 79 | kabul_1915_mk | date_start | 1915-01-01 | 1915 |
| MARKERS | 80 | khujand_1916_mk | date_start | 1916-07-01 | 1916 |
| MARKERS | 81 | semirechye_1916_mk | date_start | 1916-08-01 | 1916 |
| MARKERS | 82 | mashhad_1918_mk | date_start | 1918-08-01 | 1918 |
| MARKERS | 83 | bukhara_1920_mk | date_start | 1920-08-28 | 1920 |
| MARKERS | 84 | khiva_1920_mk | date_start | 1920-02-01 | 1920 |
| MARKERS | 85 | rawalpindi_1919_mk | date_start | 1919-08-08 | 1919 |
| MARKERS | 86 | baljuvan_1922_mk | date_start | 1922-08-04 | 1922 |
| NONCOMBATANT_MARKERS | 0 | nc_ganja_1804 | date_start | 1804-01-03 | 1804 |
| NONCOMBATANT_MARKERS | 1 | nc_erivan_sieges | date_start | 1804-07 | 1804 |
| NONCOMBATANT_MARKERS | 2 | nc_lenkoran_1813 | date_start | 1813-01-01 | 1813 |
| NONCOMBATANT_MARKERS | 3 | nc_local_guides | date_start | 1810-03 | 1810 |
| NONCOMBATANT_MARKERS | 4 | nc_cossack_deaths | date_start | 1801-02-27 | 1801 |
| NONCOMBATANT_MARKERS | 6 | nc_kabul_cantonment | date_start | 1839-08 | 1839 |
| NONCOMBATANT_MARKERS | 7 | nc_retreat_route | date_start | 1842-01-06 | 1842 |
| NONCOMBATANT_MARKERS | 8 | nc_army_indus_camp | date_start | 1839-02 | 1839 |
| NONCOMBATANT_MARKERS | 11 | nc_ak_mechet_garrison | date_start | 1853-07-27 | 1853 |
| NONCOMBATANT_MARKERS | 14 | nc_tashkent_siege | date_start | 1865-05-09 | 1865 |
| NONCOMBATANT_MARKERS | 15 | nc_geok_tepe_massacre | date_start | 1881-01-12 | 1881 |
| NONCOMBATANT_MARKERS | 16 | nc_maiwand_retreat | date_start | 1880-07-27 | 1880 |
| NONCOMBATANT_MARKERS | 17 | nc_kandahar_civilians | date_start | 1880-07-28 | 1880 |
| NONCOMBATANT_MARKERS | 19 | herat_1856_mk | date_start | 1856-10-11 | 1856 |
| NONCOMBATANT_MARKERS | 21 | kabul_stoletov_1878 | date_start | 1878-08-10 | 1878 |
| NONCOMBATANT_MARKERS | 22 | nc_panjdeh_civilians | date_start | 1885-03-30 | 1885 |
| NONCOMBATANT_MARKERS | 23 | nc_durand_line_tribes | date_start | 1893-11-12 | 1893 |
| NONCOMBATANT_MARKERS | 24 | nc_pamir_divided_villages | date_start | 1895-03-11 | 1895 |
| NONCOMBATANT_MARKERS | 25 | nc_guru_massacre | date_start | 1904-03-31 | 1904 |
| NONCOMBATANT_MARKERS | 29 | urkun_refugees_mk | date_start | 1916-08-01 | 1916 |
| NONCOMBATANT_MARKERS | 30 | persia_famine_mk | date_start | 1917-01-01 | 1917 |
| PERIODIZATION_MARKERS | 2 | period_traditional_1813 | date_start | 1813-10-12 | 1813 |
| PERIODIZATION_MARKERS | 3 | period_ingram_1828 | date_start | 1828-02-10 | 1828 |
| PERIODIZATION_MARKERS | 4 | period_schimmelpenninck_1801 | date_start | 1801-01-12 | 1801 |
| PERIODIZATION_MARKERS | 5 | period_sergeev_1856 | date_start | 1856-03-30 | 1856 |
| PERIODIZATION_MARKERS | 6 | period_ingram_1828_terminal | date_start | 1828-02-10 | 1828 |
| PERIODIZATION_MARKERS | 7 | period_hopkirk_1837 | date_start | 1837-11 | 1837 |
| PERIODIZATION_MARKERS | 8 | period_edwardes_1842 | date_start | 1842-10 | 1842 |
| PERIODIZATION_MARKERS | 10 | period_ak_mechet_1853 | date_start | 1853-07-27 | 1853 |
| PERIODIZATION_MARKERS | 13 | period_tashkent_1865 | date_start | 1865-06-17 | 1865 |
| PERIODIZATION_MARKERS | 14 | period_khiva_1873 | date_start | 1873-06-10 | 1873 |
| PERIODIZATION_MARKERS | 15 | period_panjdeh_1885 | date_start | 1885-03-30 | 1885 |
| PERIODIZATION_MARKERS | 18 | period_durand_1893 | date_start | 1893-11-12 | 1893 |
| PERIODIZATION_MARKERS | 19 | period_pamir_1895 | date_start | 1895-03-11 | 1895 |
| PERIODIZATION_MARKERS | 20 | period_russo_japanese_1904 | date_start | 1904-02-08 | 1904 |
| PERIODIZATION_MARKERS | 21 | period_anglo_russian_1907 | date_start | 1907-08-31 | 1907 |
| PERIODIZATION_MARKERS | 22 | period_1907_mk | date_start | 1907-08-31 | 1907 |
| PERIODIZATION_MARKERS | 23 | period_1914_mk | date_start | 1914-08-01 | 1914 |
| PERIODIZATION_MARKERS | 24 | period_1917_mk | date_start | 1917-02-01 | 1917 |
| PERIODIZATION_MARKERS | 25 | period_1921_mk | date_start | 1921-02-28 | 1921 |

## D03

查询类别改变

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| ROUTES | 111 | ottoman_caliphal_response | category | route_military | route_culture |
| ROUTES | 113 | transcaspian_railway_1898 | category | route_military | route_trade |
| MARKERS | 33 | conolly_first_use_mk | category | marker_key | marker_periodization |

## D04

未带入的途经记录组

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| WAYPOINTS | 0 | elphinstone_mission | waypoints | 5 | 未带入 |
| WAYPOINTS | 1 | moorcroft_travels | waypoints | 8 | 未带入 |
| WAYPOINTS | 2 | nazarov_kokand | waypoints | 3 | 未带入 |
| WAYPOINTS | 3 | morier_persia | waypoints | 5 | 未带入 |
| WAYPOINTS | 4 | abbas_mirza_campaigns | waypoints | 5 | 未带入 |
| WAYPOINTS | 5 | ottoman_caucasus_1806 | waypoints | 7 | 未带入 |
| WAYPOINTS | 6 | ranjit_singh_expansion | waypoints | 5 | 未带入 |
| WAYPOINTS | 7 | durrani_collapse_1800 | waypoints | 5 | 未带入 |
| WAYPOINTS | 8 | gardane_mission | waypoints | 8 | 未带入 |
| WAYPOINTS | 9 | common_approach | waypoints | 4 | 未带入 |
| WAYPOINTS | 10 | pottinger_route | waypoints | 4 | 未带入 |
| WAYPOINTS | 11 | christie_route | waypoints | 5 | 未带入 |
| WAYPOINTS | 12 | malcolm1 | waypoints | 5 | 未带入 |
| WAYPOINTS | 13 | malcolm2_jones | waypoints | 5 | 未带入 |
| WAYPOINTS | 14 | tsitsianov | waypoints | 5 | 未带入 |
| WAYPOINTS | 15 | kotlyarevsky | waypoints | 3 | 未带入 |
| WAYPOINTS | 16 | paskevich | waypoints | 7 | 未带入 |
| WAYPOINTS | 17 | paul_expedition | waypoints | 2 | 未带入 |
| WAYPOINTS | 18 | muravyov | waypoints | 2 | 未带入 |
| WAYPOINTS | 19 | meyendorff | waypoints | 2 | 未带入 |
| WAYPOINTS | 20 | bekovich | waypoints | 6 | 未带入 |
| WAYPOINTS | 21 | trade_khiva_slaves | waypoints | 4 | 未带入 |
| WAYPOINTS | 22 | culture_trigonometrical_survey | waypoints | 5 | 未带入 |
| WAYPOINTS | 23 | culture_russian_orientalism | waypoints | 4 | 未带入 |
| WAYPOINTS | 24 | culture_khanates_diplomacy | waypoints | 5 | 未带入 |
| WAYPOINTS | 25 | culture_public_panic | waypoints | 2 | 未带入 |
| WAYPOINTS | 26 | culture_qajar_portraiture | waypoints | 2 | 未带入 |
| WAYPOINTS | 27 | culture_travel_writing | waypoints | 4 | 未带入 |
| WAYPOINTS | 28 | trade_bombay_bushire | waypoints | 2 | 未带入 |
| WAYPOINTS | 29 | trade_bukhara_herat_persia | waypoints | 3 | 未带入 |
| WAYPOINTS | 30 | trade_orenburg_bukhara | waypoints | 3 | 未带入 |
| WAYPOINTS | 31 | masson_afghanistan | waypoints | 4 | 未带入 |
| WAYPOINTS | 32 | rawlinson_persia | waypoints | 4 | 未带入 |
| WAYPOINTS | 33 | wood_oxus_1836 | waypoints | 6 | 未带入 |
| WAYPOINTS | 34 | mohammad_shah_herat | waypoints | 4 | 未带入 |
| WAYPOINTS | 35 | conolly_1829 | waypoints | 6 | 未带入 |
| WAYPOINTS | 36 | burnes_1831 | waypoints | 7 | 未带入 |
| WAYPOINTS | 37 | army_of_indus_1839 | waypoints | 6 | 未带入 |
| WAYPOINTS | 38 | kabul_retreat_1842 | waypoints | 6 | 未带入 |
| WAYPOINTS | 39 | pollock_1842 | waypoints | 4 | 未带入 |
| WAYPOINTS | 40 | conolly_stoddart_1842 | waypoints | 4 | 未带入 |
| WAYPOINTS | 41 | jalalabad_siege | waypoints | 1 | 未带入 |
| WAYPOINTS | 42 | kalat_i_ghilzai | waypoints | 1 | 未带入 |
| WAYPOINTS | 43 | nott_1842 | waypoints | 4 | 未带入 |
| WAYPOINTS | 44 | istalif_1842 | waypoints | 1 | 未带入 |
| WAYPOINTS | 45 | mohan_lal_network | waypoints | 3 | 未带入 |
| WAYPOINTS | 46 | lady_sale_captivity | waypoints | 4 | 未带入 |
| WAYPOINTS | 47 | paskevich_caucasus_1828 | waypoints | 4 | 未带入 |
| WAYPOINTS | 48 | perovsky_orenburg_line | waypoints | 3 | 未带入 |
| WAYPOINTS | 49 | culture_kazakh_statutes | waypoints | 3 | 未带入 |
| WAYPOINTS | 50 | culture_polish_exiles | waypoints | 4 | 未带入 |
| WAYPOINTS | 51 | demaison_bukhara_1834 | waypoints | 3 | 未带入 |
| WAYPOINTS | 52 | bukharan_embassy_1836 | waypoints | 4 | 未带入 |
| WAYPOINTS | 53 | trade_russian_bukhara_caravans | waypoints | 4 | 未带入 |
| WAYPOINTS | 54 | culture_naqshbandi_network | waypoints | 6 | 未带入 |
| WAYPOINTS | 55 | conolly_khiva_attempt | waypoints | 2 | 未带入 |
| WAYPOINTS | 56 | culture_afghan_war_legacy | waypoints | 4 | 未带入 |
| WAYPOINTS | 57 | culture_russian_lit | waypoints | 5 | 未带入 |
| WAYPOINTS | 58 | culture_travel_golden_age | waypoints | 5 | 未带入 |
| WAYPOINTS | 59 | herat_siege_1837 | waypoints | 3 | 未带入 |
| WAYPOINTS | 60 | humboldt_1829 | waypoints | 9 | 未带入 |
| WAYPOINTS | 61 | kabul_uprising_1841 | waypoints | 2 | 未带入 |
| WAYPOINTS | 62 | kenesary_1837 | waypoints | 4 | 未带入 |
| WAYPOINTS | 63 | caucasus_imamate_1829 | waypoints | 6 | 未带入 |
| WAYPOINTS | 64 | sikh_empire_1828 | waypoints | 5 | 未带入 |
| WAYPOINTS | 65 | kutebar_1838 | waypoints | 4 | 未带入 |
| WAYPOINTS | 66 | macnaghten_killed | waypoints | 2 | 未带入 |
| WAYPOINTS | 67 | perovsky_1839 | waypoints | 3 | 未带入 |
| WAYPOINTS | 68 | pottinger_herat | waypoints | 2 | 未带入 |
| WAYPOINTS | 69 | trade_herat_india | waypoints | 4 | 未带入 |
| WAYPOINTS | 70 | trade_indus_kabul | waypoints | 5 | 未带入 |
| WAYPOINTS | 71 | trade_steppe_forts | waypoints | 4 | 未带入 |
| WAYPOINTS | 72 | vitkevich_1837 | waypoints | 6 | 未带入 |
| WAYPOINTS | 73 | culture_ottoman_caliphate | waypoints | 10 | 未带入 |
| WAYPOINTS | 74 | kenesary_khan_1842 | waypoints | 5 | 未带入 |
| WAYPOINTS | 75 | izzet_kutebar_1853 | waypoints | 4 | 未带入 |
| WAYPOINTS | 76 | kokand_defense_1850s | waypoints | 4 | 未带入 |
| WAYPOINTS | 77 | french_crimean_1854 | waypoints | 3 | 未带入 |
| WAYPOINTS | 78 | sindh_1843 | waypoints | 3 | 未带入 |
| WAYPOINTS | 79 | sikh_war1 | waypoints | 2 | 未带入 |
| WAYPOINTS | 80 | sikh_war2 | waypoints | 3 | 未带入 |
| WAYPOINTS | 81 | ak_mechet_1853 | waypoints | 4 | 未带入 |
| WAYPOINTS | 82 | kopal_verny | waypoints | 4 | 未带入 |
| WAYPOINTS | 83 | crimean_war | waypoints | 3 | 未带入 |
| WAYPOINTS | 84 | dogra_expansion_1846 | waypoints | 4 | 未带入 |
| WAYPOINTS | 85 | culture_masterly_inactivity | waypoints | 2 | 未带入 |
| WAYPOINTS | 86 | culture_sikh_empire_fall | waypoints | 1 | 未带入 |
| WAYPOINTS | 87 | chernyaev_1864 | waypoints | 4 | 未带入 |
| WAYPOINTS | 88 | tashkent_1865 | waypoints | 3 | 未带入 |
| WAYPOINTS | 89 | samarkand_1868 | waypoints | 3 | 未带入 |
| WAYPOINTS | 90 | roberts_march_1880 | waypoints | 4 | 未带入 |
| WAYPOINTS | 91 | merv_panjdeh_1885 | waypoints | 4 | 未带入 |
| WAYPOINTS | 92 | forsyth_mission | waypoints | 5 | 未带入 |
| WAYPOINTS | 93 | schuyler_turkestan | waypoints | 6 | 未带入 |
| WAYPOINTS | 94 | stoletov_mission_1878 | waypoints | 4 | 未带入 |
| WAYPOINTS | 95 | sher_ali_diplomacy | waypoints | 4 | 未带入 |
| WAYPOINTS | 96 | anglo_persian_war_1856 | waypoints | 6 | 未带入 |
| WAYPOINTS | 97 | kuropatkin_kashgar | waypoints | 3 | 未带入 |
| WAYPOINTS | 98 | vambery_1863 | waypoints | 4 | 未带入 |
| WAYPOINTS | 99 | transcaspian_railway_1898 | waypoints | 7 | 未带入 |
| WAYPOINTS | 100 | afghan_boundary_1885 | waypoints | 3 | 未带入 |
| WAYPOINTS | 101 | younghusband_pamir_1889_91 | waypoints | 7 | 未带入 |
| WAYPOINTS | 102 | ionov_pamir_1891_94 | waypoints | 7 | 未带入 |
| WAYPOINTS | 103 | chitral_expedition_1895 | waypoints | 7 | 未带入 |
| WAYPOINTS | 104 | curzon_1888_journey | waypoints | 8 | 未带入 |
| WAYPOINTS | 105 | younghusband_tibet_1904 | waypoints | 5 | 未带入 |
| WAYPOINTS | 106 | persian_constitutional_1906 | waypoints | 5 | 未带入 |
| WAYPOINTS | 107 | niedermayer_hentig_1915 | waypoints | 7 | 未带入 |
| WAYPOINTS | 108 | central_asian_revolt_1916 | waypoints | 7 | 未带入 |
| WAYPOINTS | 109 | malleson_mission_1918 | waypoints | 5 | 未带入 |
| WAYPOINTS | 110 | basmachi_1918 | waypoints | 4 | 未带入 |
| WAYPOINTS | 111 | third_anglo_afghan_1919 | waypoints | 6 | 未带入 |
| WAYPOINTS | 112 | soviet_bukhara_1920 | waypoints | 5 | 未带入 |
| WAYPOINTS | 113 | qing_tibet_1910 | waypoints | 5 | 未带入 |
| WAYPOINTS | 114 | darcys_oil_1901 | waypoints | 4 | 未带入 |
| WAYPOINTS | 115 | berlin_baghdad_railway | waypoints | 5 | 未带入 |
| WAYPOINTS | 116 | istanbul_iranian_constitutionalists | waypoints | 4 | 未带入 |

## D05

由外部补入的边界

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| boundaryGeoJSON | 0 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 1 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 2 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 3 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 4 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 5 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 6 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 7 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 8 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 9 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 10 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 11 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 12 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 13 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 14 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 15 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 16 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 17 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 18 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 19 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 20 |  | features | 原版边界 | 调用方补入 |
| boundaryGeoJSON | 21 |  | features | 原版边界 | 调用方补入 |

## D06

路线书目条数增加

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| ROUTES | 0 | morier_persia | references | 5 | 6 |
| ROUTES | 1 | common_approach | references | 5 | 6 |
| ROUTES | 2 | pottinger_route | references | 5 | 8 |
| ROUTES | 3 | christie_route | references | 5 | 6 |
| ROUTES | 4 | malcolm1 | references | 5 | 6 |
| ROUTES | 6 | malcolm2_jones | references | 6 | 7 |
| ROUTES | 7 | tsitsianov | references | 6 | 7 |
| ROUTES | 8 | kotlyarevsky | references | 5 | 6 |
| ROUTES | 9 | paskevich | references | 7 | 8 |
| ROUTES | 11 | moorcroft_travels | references | 6 | 7 |
| ROUTES | 12 | abbas_mirza_campaigns | references | 6 | 10 |
| ROUTES | 13 | paul_expedition | references | 8 | 11 |
| ROUTES | 14 | ottoman_caucasus_1806 | references | 5 | 6 |
| ROUTES | 16 | muravyov | references | 4 | 5 |
| ROUTES | 18 | gardane_mission | references | 5 | 6 |
| ROUTES | 19 | durrani_collapse_1800 | references | 6 | 7 |
| ROUTES | 20 | bekovich | references | 4 | 5 |
| ROUTES | 30 | army_of_indus_1839 | references | 9 | 11 |
| ROUTES | 32 | kabul_uprising_1841 | references | 9 | 11 |
| ROUTES | 33 | kabul_retreat_1842 | references | 9 | 11 |
| ROUTES | 35 | pollock_1842 | references | 9 | 11 |
| ROUTES | 36 | nott_1842 | references | 9 | 11 |
| ROUTES | 42 | jalalabad_siege | references | 9 | 11 |
| ROUTES | 43 | kalat_i_ghilzai | references | 8 | 10 |
| ROUTES | 44 | istalif_1842 | references | 8 | 10 |
| ROUTES | 45 | mohan_lal_network | references | 9 | 11 |
| ROUTES | 46 | lady_sale_captivity | references | 8 | 10 |
| ROUTES | 48 | macnaghten_killed | references | 8 | 10 |
| ROUTES | 58 | raim_1847 | references | 8 | 9 |
| ROUTES | 59 | aral_survey | references | 4 | 5 |
| ROUTES | 60 | kopal_verny | references | 4 | 5 |
| ROUTES | 61 | ak_mechet_1853 | references | 9 | 10 |
| ROUTES | 62 | kokand_defense_1850s | references | 6 | 7 |
| ROUTES | 75 | trans_ili_1851 | references | 4 | 5 |
| ROUTES | 77 | raim_fort_1847 | references | 4 | 5 |
| ROUTES | 78 | aral_flotilla_1848 | references | 4 | 5 |
| ROUTES | 79 | first_ak_mechet_1852 | references | 4 | 5 |
| ROUTES | 80 | ak_mechet_siege_1853 | references | 6 | 7 |
| ROUTES | 83 | syr_darya_forts_chain | references | 6 | 7 |
| ROUTES | 85 | anglo_persian_war_1856 | references | 5 | 6 |
| ROUTES | 86 | chernyaev_1864 | references | 6 | 7 |
| ROUTES | 87 | tashkent_1865 | references | 7 | 8 |
| ROUTES | 88 | samarkand_1868 | references | 7 | 8 |
| ROUTES | 89 | khiva_1873 | references | 7 | 8 |
| ROUTES | 90 | kokand_1876 | references | 7 | 8 |
| ROUTES | 91 | stoletov_mission_1878 | references | 7 | 8 |
| ROUTES | 98 | geok_tepe_1881 | references | 7 | 8 |
| ROUTES | 99 | merv_panjdeh_1885 | references | 7 | 8 |
| ROUTES | 102 | valikhanov_1858 | references | 6 | 7 |
| ROUTES | 105 | schuyler_turkestan | references | 6 | 7 |
| ROUTES | 106 | vambery_1863 | references | 7 | 8 |
| ROUTES | 108 | british_persian_gulf_1856 | references | 4 | 5 |
| ROUTES | 111 | ottoman_caliphal_response | references | 6 | 8 |
| ROUTES | 122 | younghusband_tibet_1904 | references | 5 | 6 |
| ROUTES | 129 | qing_pamir_defense_1889 | references | 4 | 5 |
| ROUTES | 136 | central_asian_revolt_1916 | references | 6 | 8 |
| ROUTES | 137 | malleson_mission_1918 | references | 4 | 5 |
| ROUTES | 140 | soviet_bukhara_1920 | references | 6 | 8 |
| TRADE_ROUTES | 0 | trade_orenburg_bukhara | references | 6 | 8 |
| TRADE_ROUTES | 1 | trade_bombay_bushire | references | 5 | 10 |
| TRADE_ROUTES | 2 | trade_bukhara_herat_persia | references | 5 | 8 |
| TRADE_ROUTES | 8 | trade_syr_darya | references | 6 | 7 |
| TRADE_ROUTES | 10 | trade_aral_sea | references | 4 | 5 |
| TRADE_ROUTES | 11 | trade_transcaspian | references | 6 | 7 |
| TRADE_ROUTES | 12 | trade_transcaspian_samarkand | references | 7 | 8 |
| TRADE_ROUTES | 17 | darcys_oil_1901 | references | 2 | 4 |
| TRADE_ROUTES | 18 | berlin_baghdad_railway | references | 5 | 7 |
| CULTURE_ROUTES | 1 | culture_qajar_portraiture | references | 5 | 8 |
| CULTURE_ROUTES | 2 | culture_public_panic | references | 4 | 5 |
| CULTURE_ROUTES | 5 | culture_khanates_diplomacy | references | 4 | 7 |
| CULTURE_ROUTES | 8 | culture_afghan_war_legacy | references | 5 | 7 |
| CULTURE_ROUTES | 24 | ottoman_caliphal_diplomacy | references | 8 | 9 |
| CULTURE_ROUTES | 25 | istanbul_iranian_constitutionalists | references | 3 | 4 |

## D07

网址配文变化

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| ROUTES | 18 | gardane_mission | ref_urls[2] | 第3位原配文 | 第2位移位且配文变动 |
| ROUTES | 28 | vitkevich_1837 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 31 | perovsky_1839 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 38 | kenesary_1837 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 42 | jalalabad_siege | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 57 | izzet_kutebar_1853 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 61 | ak_mechet_1853 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 62 | kokand_defense_1850s | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 64 | french_crimean_1854 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 80 | ak_mechet_siege_1853 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 81 | dost_balkh_1849 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 103 | russian_ili_1871 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 111 | ottoman_caliphal_response | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 111 | ottoman_caliphal_response | ref_urls[3] | 第4位原配文 | 第2位移位且配文变动 |
| ROUTES | 113 | transcaspian_railway_1898 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 117 | durand_line_1893 | ref_urls[2] | 第3位原配文 | 第1位移位且配文变动 |
| ROUTES | 120 | curzon_1888_journey | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 123 | anglo_russian_1907 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 123 | anglo_russian_1907 | ref_urls[2] | 第3位原配文 | 第2位移位且配文变动 |
| ROUTES | 128 | grombchevsky_pamir_1885 | ref_urls[2] | 第3位原配文 | 第1位移位且配文变动 |
| ROUTES | 130 | fukushima_ride_1892 | ref_urls[2] | 第3位原配文 | 第2位移位且配文变动 |
| ROUTES | 134 | persian_constitutional_1906 | ref_urls[3] | 第4位原配文 | 第3位移位且配文变动 |
| ROUTES | 135 | niedermayer_hentig_1915 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 135 | niedermayer_hentig_1915 | ref_urls[2] | 第3位原配文 | 第2位移位且配文变动 |
| ROUTES | 135 | niedermayer_hentig_1915 | ref_urls[4] | 第5位原配文 | 第3位移位且配文变动 |
| ROUTES | 136 | central_asian_revolt_1916 | ref_urls[0] | 第1位原配文 | 第1位同位配文变动 |
| ROUTES | 136 | central_asian_revolt_1916 | ref_urls[1] | 第2位原配文 | 第2位同位配文变动 |
| ROUTES | 136 | central_asian_revolt_1916 | ref_urls[2] | 第3位原配文 | 第3位同位配文变动 |
| ROUTES | 136 | central_asian_revolt_1916 | ref_urls[4] | 第5位原配文 | 第4位移位且配文变动 |
| ROUTES | 137 | malleson_mission_1918 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 137 | malleson_mission_1918 | ref_urls[3] | 第4位原配文 | 第2位移位且配文变动 |
| ROUTES | 138 | basmachi_1918 | ref_urls[2] | 第3位原配文 | 第1位移位且配文变动 |
| ROUTES | 139 | third_anglo_afghan_1919 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| ROUTES | 140 | soviet_bukhara_1920 | ref_urls[2] | 第3位原配文 | 第1位移位且配文变动 |
| ROUTES | 140 | soviet_bukhara_1920 | ref_urls[5] | 第6位原配文 | 第2位移位且配文变动 |
| ROUTES | 141 | qing_tibet_1910 | ref_urls[5] | 第6位原配文 | 第1位移位且配文变动 |
| TRADE_ROUTES | 17 | darcys_oil_1901 | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| TRADE_ROUTES | 18 | berlin_baghdad_railway | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| CULTURE_ROUTES | 15 | culture_masterly_inactivity | ref_urls[1] | 第2位原配文 | 第1位移位且配文变动 |
| CULTURE_ROUTES | 16 | culture_sikh_empire_fall | ref_urls[2] | 第3位原配文 | 第2位移位且配文变动 |
| CULTURE_ROUTES | 24 | ottoman_caliphal_diplomacy | ref_urls[0] | 第1位原配文 | 第1位同位配文变动 |
| CULTURE_ROUTES | 24 | ottoman_caliphal_diplomacy | ref_urls[1] | 第2位原配文 | 第2位同位配文变动 |
| CULTURE_ROUTES | 24 | ottoman_caliphal_diplomacy | ref_urls[2] | 第3位原配文 | 第3位同位配文变动 |
| CULTURE_ROUTES | 24 | ottoman_caliphal_diplomacy | ref_urls[3] | 第4位原配文 | 第4位同位配文变动 |
| CULTURE_ROUTES | 24 | ottoman_caliphal_diplomacy | ref_urls[4] | 第5位原配文 | 第5位同位配文变动 |
| CULTURE_ROUTES | 24 | ottoman_caliphal_diplomacy | ref_urls[5] | 第6位原配文 | 第6位同位配文变动 |

## D08

直接查询遗漏多地点事件的位置

| 原表 | 序号 | 原标识或父键 | 字段 | 原值或来源 | 观察到的结果 |
|---|---:|---|---|---|---|
| GLOBAL_EVENTS | 47 |  | locs | 3 个位置 | 原型直接查询未带入位置 |
| GLOBAL_EVENTS | 50 |  | locs | 3 个位置 | 原型直接查询未带入位置 |
| GLOBAL_EVENTS | 56 |  | locs | 2 个位置 | 原型直接查询未带入位置 |
