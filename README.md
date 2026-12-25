# Snow Courses

[Open Snow Courses](https://coolcode.ca/snowcourses/) to compare the same survey period at a B.C. snow course across years, or the same calendar date at one of six Fraser basin automated stations.

<!-- coolcode:guide -->
At Grouse Mountain, crews found 315 cm of snow on both visits. Choose **Melt both** to see why a square metre held 630 more litres of water in 1972 than in 1952. Select **Same month and day only** to compare two April 29 visits, then try another B.C. course.
Try Grouse Mountain’s April survey, then select Barkerville under Automated station to compare the same date across earlier winters. Follow the full October–September season against earlier same-period medians, inspect sample sizes and share the station, measurement, date and year in one link. In B.C. & the Swiss Alps, choose a B.C. course and find the Swiss plot with the smallest average depth difference across shared visit dates.
In Snow to river, compare Barkerville in 2023 and 2012. Jump to the largest spring flow at Hope and slide back to see how much water was still in the snow. Each year shows its number of days with both observations.
<!-- /coolcode:guide -->

[Browse snow station profiles](https://coolcode.ca/snowcourses/courses/) to see the latest unflagged measurement with a same-period baseline from at least two earlier years. Each profile links to the provincial source files and opens its selected station, date, year and metric in the explorer. Follow links to other stations using the same reporting period, method and measurement. The links show observation dates and any available elevations. The stations are ordered by survey year, then elevation.

## Same depth, different water

[Start with the snow](https://coolcode.ca/snowcourses/?melt=3A01.1952-01-25.1972-01-31&step=snow#melt) or [open the melted view](https://coolcode.ca/snowcourses/?melt=3A01.1952-01-25.1972-01-31#melt). The columns share a scale. The full height is the recorded snow depth. Melting changes the level to the measured water equivalent. On one square metre, each millimetre of water represents one litre. This thought experiment assumes every drop stays in place.

| Grouse Mountain, 3A01 | Official period | Depth | Water equivalent | Water on 1 m² |
| --- | --- | ---: | ---: | ---: |
| January 25, 1952 | February 1 | 315 cm | 643 mm | 643 L |
| January 31, 1972 | February 1 | 315 cm | 1,273 mm | 1,273 L |
| April 29, 1964 | May 1 | 462 cm | 2,123 mm | 2,123 L |
| April 29, 1974 | May 1 | 462 cm | 2,426 mm | 2,426 L |

The first pair shares an official period. [The second pair](https://coolcode.ca/snowcourses/?melt=3A01.1964-04-29.1974-04-29&same=1#melt) also shares the calendar month and day. Its water gap was still 303 L per square metre. Course readings are averages along a survey route. These four visits illustrate differences in the snow and cannot establish a trend or predict runoff.

The browser matches manual records in the [B.C. archive](https://catalogue.data.gov.bc.ca/dataset/705df46f-e9d6-4124-bc4a-66f54c07b228) and [current surveys](https://catalogue.data.gov.bc.ca/dataset/12472805-6f6d-457b-8db2-5c1f42a00099). We require a single reading per course, winter and nominal survey period. Pairs must share the published depth, with positive numeric measurements and no source flags. For January surveys that took place in December, the selector uses the following survey year. Equal water readings remain eligible. Each course opens at the largest absolute water difference available under the selected filter. **Check these readings** links directly to both winters in the full explorer.

We estimate density in kg/m³ by dividing water equivalent in millimetres by snow depth in centimetres and multiplying by 100. For this comparison we apply the 50–600 kg/m³ density screen described in the readme for Environment and Climate Change Canada’s [Canadian historical snow survey data](https://open.canada.ca/data/en/dataset/f57afb37-90c7-4ff0-a757-ba792a4f40a1) gridded averages. All readings remain available in the regular station view. See [B.C.’s field sampling method](https://www2.gov.bc.ca/gov/content/environment/air-land-water/water/water-science-data/water-data-tools/snow-survey-data/about-snow-surveys).

The federal individual station file (`Cdn_Snow_Survey_Dataset_Lat_long_Minus_HQ-MELCC.txt`, BCE-3A01) confirms the depths and water equivalents for all four visits above. This is a spot check. The two editions differ on some other dates, including December 28, 1984 at Grouse. The tool uses B.C. survey records throughout. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada) and [Open Government Licence – British Columbia](https://pub.data.gov.bc.ca/license/OGL-vbc2.0.pdf).

## Following one snow season

The seasonal graph follows October through September at the selected station. It plots that winter’s latest reading for each nominal survey period or automated date, alongside the median of earlier winters for that date. Each earlier winter supplies one median per period. Flagged readings remain visible in the selected year and are excluded from earlier-year medians. The table reports dates, flags, missing measurements and baseline sample sizes. The dashed line and solid line use the same scale. A missing numeric measurement breaks the line.

## Reading a comparison

Snow depth is measured in centimetres. Snow water equivalent is the depth in millimetres of water contained in that snow. Use the measurement selector to switch the chart and historical median. The period chart plots every numeric observation on a dated axis. Open markers identify source flags. The CSV and table also retain missing readings. The comparison year selects a reading and changes which earlier years enter the median. Where several readings share a period and year, the summary uses the last reading, and each earlier year contributes its median of eligible values.

Manual courses use the province’s nominal survey periods, such as April 1, even when the field crew visited a few days earlier or later. The observation date stays visible. Source flags are shown in the table. Flagged manual records and missing values do not enter the historical median. A measured numeric zero does. Some archived courses no longer report.

The automatic series covers Yellowhead Lake, McBride Upper, Barkerville, Mount Timothy, Mission Ridge and Shovelnose Mountain. We join the provincial daily water-equivalent archive with 16:00 UTC readings from the current hourly files. Only the current hourly file supplies automated snow depth in this edition. Negative and blank values are treated as unavailable. Automatic measurements and field surveys have independent station IDs and are compared within their own method.

## Sources and refresh

The [Province of British Columbia’s data package](https://github.com/bcgov/bcsnowdata) documents the [manual archive](https://www.env.gov.bc.ca/wsd/data_searches/snow/asws/data/allmss_archive.csv), [current manual surveys](https://www.env.gov.bc.ca/wsd/data_searches/snow/asws/data/allmss_current.csv), [daily automated water archive](https://www.env.gov.bc.ca/wsd/data_searches/snow/asws/data/SW_DailyArchive.csv), [current water equivalent](https://www.env.gov.bc.ca/wsd/data_searches/snow/asws/data/SW.csv) and [current depth](https://www.env.gov.bc.ca/wsd/data_searches/snow/asws/data/SD.csv). Contains information licensed under the Open Government Licence – British Columbia.

A daily GitHub Action fetches the five files, validates coverage and publishes the complete snapshot. Data retrieved records the successful download in UTC. Latest source date records the newest included numeric observation. A failed refresh preserves the last published comparison. Run `python3 scripts/refresh.py`, `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests` and `python3 scripts/build.py`. Source preparation is independent of the offline static build.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [refresh.yml](.github/workflows/refresh.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/snowcourses/actions) with the [published freshness data](https://coolcode.ca/snowcourses/status.json).
<!-- /schedule-reliability -->

## Comparing manual snow depths

[Compare B.C. with the Swiss Alps](https://coolcode.ca/snowcourses/?view=alps). Each pair uses the B.C. visit date and the SLF manual study plot's 06:00 UTC date. The chart includes unflagged B.C. depths and Swiss HS measurements. It keeps zeroes, drops missing values and orders visits by date. Closest depths minimizes mean absolute difference over each plot's own shared dates, requiring ten dates for that suggestion. Short records remain selectable. Weather, elevations and years can differ.

[WSL Institute for Snow and Avalanche Research SLF](https://www.slf.ch/) provides [manual study plot records](https://measurement-data.slf.ch/study-plot/) ([DOI](https://doi.org/10.16904/envidat.408), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [terms](https://www.slf.ch/en/services-and-products/slf-data-service/)). CoolCode filters, pairs and calculates differences. Visitors only fetch the local snapshot. The daily refresh runs `python3 scripts/refresh.py` and checks the Swiss bulk archive when 30 days have elapsed. A failed Swiss check warns and retains the prior edition. No account is needed. Run the ordinary tests and build before publishing on main.

## [Snow to river](https://coolcode.ca/snowcourses/?view=river)

The six automated B.C. station histories join by calendar date to a fixed March–July historical edition of [Environment and Climate Change Canada’s daily mean hydrometric archive](https://open.canada.ca/data/en/dataset/1ee9e14d-0814-5201-a3be-705809d8ee0e), Fraser River at Hope, 08MF005. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The saved edition covers 1968–2024. Choose any available station, year and date. Settings stay local and the share URL contains these choices. The CSV includes the source flags.

Daily snow water (mm) and mean flow (m³/s) have separate scales. The first highest reported value in each series is marked. Missing daily readings break the line. All reported flow values including estimates are kept. The timing comparison measures no causal relationship or speed of water travel. Rebuild the historical edition with `python3 scripts/fraser.py --last 2025` and review the archive before publication. This dated reference is independent of the routine snow update. The script checks coverage, station, dates and duplicates.
