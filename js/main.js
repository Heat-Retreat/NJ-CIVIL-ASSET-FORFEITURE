let forfeitureData = null;
let countyPopulationData = null;
let municipalityPopulationData = null;

const svg = d3.select("#chart")
  .attr("width", 700)
  .attr("height", 420);

d3.csv("data/nj-forfeiture-data.csv").then(function (raw) {
    const data = raw.filter(d => d["Unique Item ID"]);
    forfeitureData = data;

      

    data.forEach(d => {
      d.value = +String(d["Approximate Value"])
        .replace(/[$,]/g, "") || 0;

      const yearText = String(d["Month of Seized Date"] || "").slice(-2);
      d.year = /^\d{2}$/.test(yearText) ? 2000 + +yearText : null;

    });
    drawCountyRateChart();


    const years = [...new Set(data.map(d => d.year))]
      .filter(Number.isFinite)
      .sort((a, b) => a - b);

    d3.select("#year-slider")
      .attr("min", years[0])
      .attr("max", years[years.length - 1])
      .attr("step", 1)
      .attr("value", years[years.length - 1]);

    d3.select("#data-status")
      .text(`Loaded ${data.length.toLocaleString()} item records.`);

    function drawCharts(filteredData) {
      const totalValue = d3.sum(filteredData, d => d.value);

      d3.select("#overview-total")
        .text(
          `Total approximate seized value: ${d3.format("$,.0f")(totalValue)}`
        );

      // CATEGORY CHART
      const categoryTotals = d3.rollups(
        filteredData.filter(d => d["Category"]),
        values => d3.sum(values, d => d.value),
        d => d["Category"]
      ).sort((a, b) => b[1] - a[1]);

      svg.selectAll("*").remove();

      const margin = { top: 30, right: 95, bottom: 35, left: 140 };
      const width = 700;
      const height = 420;

      const x = d3.scaleLinear()
        .domain([0, d3.max(categoryTotals, d => d[1]) || 0])
        .nice()
        .range([margin.left, width - margin.right]);

      const y = d3.scaleBand()
        .domain(categoryTotals.map(d => d[0]))
        .range([margin.top, height - margin.bottom])
        .padding(0.2);

      svg.append("text")
        .attr("x", margin.left)
        .attr("y", 18)
        .attr("font-size", "16px")
        .attr("font-weight", "600")
        .text("Approximate seized value by category");

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(5).tickFormat(d3.format("$~s")));

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

      svg.selectAll("rect")
        .data(categoryTotals)
        .join("rect")
        .attr("x", margin.left)
        .attr("y", d => y(d[0]))
        .attr("width", d => x(d[1]) - margin.left)
        .attr("height", y.bandwidth())
        .attr("fill", "#9ccf7e");

      svg.selectAll(".value-label")
        .data(categoryTotals)
        .join("text")
        .attr("class", "value-label")
        .attr("x", d => x(d[1]) + 5)
        .attr("y", d => y(d[0]) + y.bandwidth() / 2)
        .attr("dominant-baseline", "middle")
        .attr("font-size", "11px")
        .text(d => d3.format("$~s")(d[1]));

      // YEAR CHART
      const yearTotals = d3.rollups(
        filteredData.filter(d => Number.isFinite(d.year)),
        values => d3.sum(values, d => d.value),
        d => d.year
      ).sort((a, b) => a[0] - b[0]);

      const yearSvg = d3.select("#year-chart")
        .attr("width", 700)
        .attr("height", 350);

      yearSvg.selectAll("*").remove();

      const yearMargin = { top: 35, right: 30, bottom: 50, left: 90 };
      const yearWidth = 700;
      const yearHeight = 350;

      const yearX = d3.scaleBand()
        .domain(yearTotals.map(d => d[0]))
        .range([yearMargin.left, yearWidth - yearMargin.right])
        .padding(0.2);

      const yearY = d3.scaleLinear()
        .domain([0, d3.max(yearTotals, d => d[1]) || 0])
        .nice()
        .range([yearHeight - yearMargin.bottom, yearMargin.top]);

      yearSvg.append("text")
        .attr("x", yearMargin.left)
        .attr("y", 18)
        .attr("font-size", "16px")
        .attr("font-weight", "600")
        .text("Approximate seized value by year");

      yearSvg.append("g")
        .attr("transform", `translate(0,${yearHeight - yearMargin.bottom})`)
        .call(d3.axisBottom(yearX).tickFormat(d3.format("d")));

      yearSvg.append("g")
        .attr("transform", `translate(${yearMargin.left},0)`)
        .call(d3.axisLeft(yearY).ticks(5).tickFormat(d3.format("$~s")));

      yearSvg.selectAll("rect")
        .data(yearTotals)
        .join("rect")
        .attr("x", d => yearX(d[0]))
        .attr("y", d => yearY(d[1]))
        .attr("width", yearX.bandwidth())
        .attr("height", d => yearHeight - yearMargin.bottom - yearY(d[1]))
        .attr("fill", "#9ccf7e");

      yearSvg.selectAll(".year-label")
        .data(yearTotals)
        .join("text")
        .attr("class", "year-label")
        .attr("x", d => yearX(d[0]) + yearX.bandwidth() / 2)
        .attr("y", d => yearY(d[1]) - 5)
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .text(d => d3.format("$~s")(d[1]));

      // COUNTY CHART
      const countyTotals = d3.rollups(
        filteredData.filter(d =>
          d["County"] &&
          d["County"] !== "State or Other Agency"
        ),
        values => d3.sum(values, d => d.value),
        d => d["County"]
      ).sort((a, b) => b[1] - a[1]);

      const countySvg = d3.select("#county-chart")
        .attr("width", 700)
        .attr("height", 620);

      countySvg.selectAll("*").remove();

      const countyMargin = { top: 35, right: 95, bottom: 35, left: 120 };
      const countyWidth = 700;
      const countyHeight = 620;

      const countyX = d3.scaleLinear()
        .domain([0, d3.max(countyTotals, d => d[1]) || 0])
        .nice()
        .range([countyMargin.left, countyWidth - countyMargin.right]);

      const countyY = d3.scaleBand()
        .domain(countyTotals.map(d => d[0]))
        .range([countyMargin.top, countyHeight - countyMargin.bottom])
        .padding(0.2);

      countySvg.append("text")
        .attr("x", countyMargin.left)
        .attr("y", 18)
        .attr("font-size", "16px")
        .attr("font-weight", "600")
        .text("Approximate seized value by county");

      countySvg.append("g")
        .attr("transform", `translate(0,${countyHeight - countyMargin.bottom})`)
        .call(d3.axisBottom(countyX).ticks(5).tickFormat(d3.format("$~s")));

      countySvg.append("g")
        .attr("transform", `translate(${countyMargin.left},0)`)
        .call(d3.axisLeft(countyY));

      countySvg.selectAll("rect")
        .data(countyTotals)
        .join("rect")
        .attr("x", countyMargin.left)
        .attr("y", d => countyY(d[0]))
        .attr("width", d => countyX(d[1]) - countyMargin.left)
        .attr("height", countyY.bandwidth())
        .attr("fill", "#9ccf7e");

      countySvg.selectAll(".county-label")
        .data(countyTotals)
        .join("text")
        .attr("class", "county-label")
        .attr("x", d => countyX(d[1]) + 5)
        .attr("y", d => countyY(d[0]) + countyY.bandwidth() / 2)
        .attr("dominant-baseline", "middle")
        .attr("font-size", "11px")
        .text(d => d3.format("$~s")(d[1]));
      drawCountyMap(filteredData);
    }

    // Start with all records.
   // Start with all records.
drawCharts(data);
drawMunicipalityRateChart();
drawSouthPlainfield(forfeitureData, municipalityPopulationData);

const matchingCaseItems = data.filter(d =>
  ["ACQUITTED", "DISMISSED"].includes(
    String(d["Case Status"]).trim().toUpperCase()
  ) &&
  String(d["Record of Returned Asset"]).trim() ===
    "No matching return record"
);

const caseItems = Array.from(
  d3.group(
    matchingCaseItems,
    d => d["Unique Item ID"]
  ).values(),
  group => group[0]
);

const caseTotalValue = d3.sum(caseItems, d => d.value);

drawPictogram(caseItems);

const dismissedAcquittedItems = Array.from(
  d3.group(
    data.filter(d =>
      ["ACQUITTED", "DISMISSED"].includes(
        String(d["Case Status"]).trim().toUpperCase()
      )
    ),
    d => d["Unique Item ID"]
  ).values(),
  group => group[0]
);

const returnRecordFound = dismissedAcquittedItems.filter(d =>
  String(d["Record of Returned Asset"]).trim() === "Return record found"
);

const noMatchPercent =
  (caseItems.length / dismissedAcquittedItems.length) * 100;

d3.select("#return-match-summary")
  .text(
    `${returnRecordFound.length.toLocaleString()} unique items have a matching return record; ` +
    `${caseItems.length.toLocaleString()} (${noMatchPercent.toFixed(1)}%) ` +
    `have no matching return record in the available dataset.`
  );


d3.select("#case-summary")
  .html(
    `<span class="big">${caseItems.length.toLocaleString()}</span> unique items, with a combined approximate ` +
    `<span class="big">value of ${d3.format("$,.0f")(caseTotalValue)}</span>, are linked to ` +
    `<span class="big">dismissed or acquitted cases</span> and have no matching return record in the available dataset.`
  );

  drawReturnMatch(caseItems.length, returnRecordFound.length);



const plotItems = caseItems.filter(d =>
  Number.isFinite(d.year) && d.value > 0
);

const caseSvg = d3.select("#case-chart")
  .attr("width", 700)
    .attr("height", 480)
  .attr("viewBox", "0 0 700 480");

  

const caseMargin = { top: 50, right: 30, bottom: 100, left: 70 };
const caseWidth = 700;
const caseHeight = 480;

const caseX = d3.scaleLog()
  .domain(d3.extent(plotItems, d => d.value))
  .range([caseMargin.left, caseWidth - caseMargin.right]);

const caseY = d3.scalePoint()
  .domain([...new Set(plotItems.map(d => d.year))].sort())
  .range([caseHeight - caseMargin.bottom, caseMargin.top])
  .padding(0.5);

  

const categoryColor = d3.scaleOrdinal()
  .domain([...new Set(plotItems.map(d => d["Category"]))])
  .range(["#9ccf7e","#c9b27c","#7fa3a8","#b87f6b","#8d86a8","#a8a07a","#6f8f6a","#c28fa0","#8a8a8a","#d0c9a8"]);

caseSvg.selectAll("*").remove();

caseSvg.append("text")
  .attr("x", caseMargin.left)
  .attr("y", 18)
  .attr("font-size", "16px")
  .attr("font-weight", "600")
  .text("Items with no matching return record");

  caseSvg.append("text")
  .attr("x", caseMargin.left)
  .attr("y", 33)
  .attr("font-size", "10px")
  .attr("fill", "#b7bdba")
  .text("Dismissed or acquitted cases · one dot per Unique Item ID");

caseSvg.append("g")
  .attr("transform", `translate(0,${caseHeight - caseMargin.bottom})`)
  .call(d3.axisBottom(caseX).ticks(6, "$~s"));

caseSvg.append("g")
  .attr("transform", `translate(${caseMargin.left},0)`)
  .call(d3.axisLeft(caseY));

  caseSvg.append("g")
  .selectAll("line")
  .data(caseY.domain())
  .join("line")
  .attr("x1", caseMargin.left)
  .attr("x2", caseWidth - caseMargin.right)
  .attr("y1", d => caseY(d))
  .attr("y2", d => caseY(d))
  .attr("stroke", "#244a28")
  .attr("stroke-width", 1)
  .attr("opacity", 0.7);

  caseSvg.append("text")
  .attr("x", caseWidth / 2)
  .attr("y", caseHeight - 52)
  .attr("text-anchor", "middle")
  .attr("font-size", "12px")
  .text("Approximate item value (log scale)");

caseSvg.append("text")
  .attr("transform", "rotate(-90)")
  .attr("x", -caseHeight / 2)
  .attr("y", 16)
  .attr("text-anchor", "middle")
  .attr("font-size", "12px")
  .text("Seizure year");

caseSvg.selectAll("circle")
  .data(plotItems)
  .join("circle")
  .attr("cx", d => caseX(d.value))
.attr("cy", d =>
  caseY(d.year) + ((+d["Unique Item ID"] % 17) - 8)
)  .attr("r", 4)
 .attr("class", "dot")
  .attr("data-color", d => categoryColor(d["Category"]))
  .attr("fill", "#5f6358").attr("opacity", 0.75)
.append("title")
.text(d =>
  `Item ID: ${d["Unique Item ID"]}
Category: ${d["Category"]}
Approximate value: ${d3.format("$,.0f")(d.value)}
Seizure year: ${d.year}`
);


caseSvg.append("text")
  .attr("x", caseMargin.left)
  .attr("y", caseHeight - 48)
  .attr("font-size", "10px")
  .attr("class", "case-legend")
  .text("Category");

const legend = caseSvg.append("g")
.attr("class", "case-legend")
  .attr("transform", `translate(${caseMargin.left}, ${caseHeight - 25})`);

categoryColor.domain().forEach((category, i) => {
  const column = i % 4;
  const row = Math.floor(i / 4);

  const legendItem = legend.append("g")
    .attr("transform", `translate(${column * 135}, ${row * 18})`);

  legendItem.append("circle")
    .attr("r", 5)
    .attr("fill", categoryColor(category));

  legendItem.append("text")
    .attr("x", 9)
    .attr("y", 4)
    .attr("font-size", "10px")
    .text(category);
});

setCaseStep(caseStep);

const caseCountyTotals = d3.rollups(
  caseItems.filter(d =>
    d["County"] &&
    d["County"] !== "State or Other Agency"
  ),
  values => ({
    value: d3.sum(values, d => d.value),
    items: values.length
  }),
  d => d["County"]
)
  .sort((a, b) => b[1].value - a[1].value);

  const topCounty = caseCountyTotals[0];

d3.select("#case-county-summary")
  .text(
    `${topCounty[0]} has the highest combined approximate value in this subset: ` +
    `${d3.format("$,.0f")(topCounty[1].value)} across ` +
    `${topCounty[1].items} unique items.`
  );

const caseCountySvg = d3.select("#case-county-chart")
  .attr("width", 700)
  .attr("height", 500);

caseCountySvg.selectAll("*").remove();

const caseCountyMargin = { top: 40, right: 115, bottom: 35, left: 120 };
const caseCountyWidth = 700;
const caseCountyHeight = 500;

const caseCountyX = d3.scaleLinear()
  .domain([0, d3.max(caseCountyTotals, d => d[1].value)])
  .nice()
  .range([
    caseCountyMargin.left,
    caseCountyWidth - caseCountyMargin.right
  ]);

const caseCountyY = d3.scaleBand()
  .domain(caseCountyTotals.map(d => d[0]))
  .range([
    caseCountyMargin.top,
    caseCountyHeight - caseCountyMargin.bottom
  ])
  .padding(0.2);

caseCountySvg.append("text")
  .attr("x", caseCountyMargin.left)
  .attr("y", 18)
  .attr("font-size", "16px")
  .attr("font-weight", "600")
  .text("Approximate value by county");

caseCountySvg.append("g")
  .attr(
    "transform",
    `translate(0,${caseCountyHeight - caseCountyMargin.bottom})`
  )
  .call(
    d3.axisBottom(caseCountyX)
      .ticks(5)
      .tickFormat(d3.format("$~s"))
  );

caseCountySvg.append("g")
  .attr("transform", `translate(${caseCountyMargin.left},0)`)
  .call(d3.axisLeft(caseCountyY));

caseCountySvg.selectAll("rect")
  .data(caseCountyTotals)
  .join("rect")
  .attr("x", caseCountyMargin.left)
  .attr("y", d => caseCountyY(d[0]))
  .attr("width", d => caseCountyX(d[1].value) - caseCountyMargin.left)
  .attr("height", caseCountyY.bandwidth())
  .attr("fill", "#9ccf7e");

caseCountySvg.selectAll("rect")
  .append("title")
  .text(d =>
    `${d[0]}\n` +
    `Approximate value: ${d3.format("$,.0f")(d[1].value)}\n` +
    `Unique items: ${d[1].items}`
  );

  
caseCountySvg.selectAll(".case-county-label")
  .data(caseCountyTotals)
  .join("text")
  .attr("class", "case-county-label")
  .attr("x", d => caseCountyX(d[1].value) + 6)
  .attr("y", d => caseCountyY(d[0]) + caseCountyY.bandwidth() / 2)
  .attr("dominant-baseline", "middle")
  .attr("font-size", "10px")
  .text(d =>
    `${d3.format("$~s")(d[1].value)} · ${d[1].items} items`
  );

    d3.select("#selected-year").text("Showing: all years");

    d3.select("#year-slider").on("input", function () {
      const selectedYear = +this.value;

      d3.select("#selected-year")
        .text(`Showing: ${selectedYear}`);

      drawCharts(data.filter(d => d.year === selectedYear));
    });

    d3.select("#all-years").on("click", function () {
      d3.select("#selected-year").text("Showing: all years");
      drawCharts(data);
    });
 });

d3.csv("data/nj-county-population.csv").then(function (raw) {
const countyPopulation = raw
  .filter(d =>
    d["County Name"] &&
    /^\d+$/.test(String(d["2025"]).replace(/,/g, ""))
  );

    d3.select("#population-status")
      .text(`Loaded population data for ${countyPopulation.length} counties.`);

      countyPopulationData = countyPopulation;

      drawCountyRateChart();

    });

function drawCountyRateChart() {
  if (!forfeitureData || !countyPopulationData) return;

  const populationByCounty = new Map(
    countyPopulationData.map(d => [
      String(d["County Name"]).trim(),
      +String(d["2025"]).replace(/,/g, "")
    ])
  );

  const countyCases = d3.rollups(
    forfeitureData.filter(d =>
      d.year === 2025 &&
      d["County"] &&
      d["County"] !== "State or Other Agency"
    ),
    values => new Set(values.map(d => d["Unique Case ID"])).size,
    d => d["County"]
  );

  const countyRates = countyCases
    .filter(d => populationByCounty.has(d[0]))
    .map(([county, cases]) => ({
      county,
      cases,
      population: populationByCounty.get(county),
      rate: (cases / populationByCounty.get(county)) * 100000
    }))
    .sort((a, b) => b.rate - a.rate);

  const highestRateCounty = countyRates[0];

d3.select("#county-rate-summary")
  .text(
    `${highestRateCounty.county} had the highest recorded 2025 seizure-case rate: ` +
    `${highestRateCounty.rate.toFixed(1)} distinct cases per 100,000 residents ` +
    `(${highestRateCounty.cases} cases; population ${d3.format(",")(highestRateCounty.population)}).`
  );

  const rateSvg = d3.select("#county-rate-chart")
    .attr("width", 700)
    .attr("height", 620);

  rateSvg.selectAll("*").remove();

  const margin = { top: 40, right: 90, bottom: 45, left: 120 };
  const width = 700;
  const height = 620;

  const x = d3.scaleLinear()
    .domain([0, d3.max(countyRates, d => d.rate)])
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3.scaleBand()
    .domain(countyRates.map(d => d.county))
    .range([margin.top, height - margin.bottom])
    .padding(0.2);

  rateSvg.append("text")
    .attr("x", margin.left)
    .attr("y", 18)
    .attr("font-size", "16px")
    .attr("font-weight", "600")
    .text("Recorded seizure cases per 100,000 residents — 2025");

  rateSvg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(5));

  rateSvg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  const bars = rateSvg.selectAll("rect")
    .data(countyRates)
    .join("rect")
    .attr("x", margin.left)
    .attr("y", d => y(d.county))
    .attr("width", d => x(d.rate) - margin.left)
    .attr("height", y.bandwidth());

  bars.append("title")
  .text(d =>
    `${d.county}\n` +
    `Population (2025): ${d3.format(",")(d.population)}\n` +
    `Distinct recorded seizure cases: ${d.cases}\n` +
    `Rate: ${d.rate.toFixed(1)} per 100,000 residents`
  );

  rateSvg.selectAll(".rate-label")
    .data(countyRates)
    .join("text")
    .attr("class", "rate-label")
    .attr("x", d => x(d.rate) + 6)
    .attr("y", d => y(d.county) + y.bandwidth() / 2)
    .attr("dominant-baseline", "middle")
    .attr("font-size", "10px")
    .text(d => d.rate.toFixed(1));
}

d3.csv("data/nj-municipality-population.csv").then(function (raw) {
    const municipalityPopulation = raw
      .filter(d =>
        d["Municipality Key"] &&
        /^\d+$/.test(String(d["Population"]).replace(/,/g, ""))
      );

    municipalityPopulationData = municipalityPopulation;
    drawMunicipalityRateChart();
    drawSouthPlainfield(forfeitureData, municipalityPopulationData);


    d3.select("#municipality-population-status")
      .text(
        `Loaded population data for ${municipalityPopulation.length} municipality records.`
      );

});

function drawMunicipalityRateChart() {
  if (!forfeitureData || !municipalityPopulationData) return;

  const populationByMunicipality = new Map(
    municipalityPopulationData.map(d => [
      String(d["Municipality Key"]).trim(),
      +String(d["Population"]).replace(/,/g, "")
    ])
  );


  const municipalityCases = d3.rollups(
    forfeitureData.filter(d =>
      d.year === 2025 &&
      d["Municipality Key"] &&
      populationByMunicipality.has(String(d["Municipality Key"]).trim())
    ),
    values => new Set(values.map(d => d["Unique Case ID"])).size,
    d => String(d["Municipality Key"]).trim()
  );

  const municipalityRates = municipalityCases
    .map(([municipality, cases]) => ({
      municipality,
      cases,
      population: populationByMunicipality.get(municipality),
      rate: (cases / populationByMunicipality.get(municipality)) * 100000
    }))
    .filter(d =>
      d.population < 50000 &&
      d.cases >= 10
    )
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 15);

    const highestRateMunicipality = municipalityRates[0];

d3.select("#municipality-rate-summary")
  .text(
    `${highestRateMunicipality.municipality} had the highest recorded 2025 seizure-case rate among included municipalities: ` +
    `${highestRateMunicipality.rate.toFixed(1)} cases per 100,000 residents ` +
    `(${highestRateMunicipality.cases} distinct cases; population ${d3.format(",")(highestRateMunicipality.population)}).`
  );


  const municipalitySvg = d3.select("#municipality-rate-chart")
    .attr("width", 700)
    .attr("height", 450);

  municipalitySvg.selectAll("*").remove();

  const margin = { top: 40, right: 100, bottom: 45, left: 140 };
  const width = 700;
  const height = 450;

  const x = d3.scaleLinear()
    .domain([0, d3.max(municipalityRates, d => d.rate)])
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3.scaleBand()
    .domain(municipalityRates.map(d => d.municipality))
    .range([margin.top, height - margin.bottom])
    .padding(0.2);

  municipalitySvg.append("text")
    .attr("x", margin.left)
    .attr("y", 18)
    .attr("font-size", "16px")
    .attr("font-weight", "600")
    .text("Highest rates among municipalities under 50,000 residents — 2025");

  municipalitySvg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(5));

  municipalitySvg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  const bars = municipalitySvg.selectAll("rect")
    .data(municipalityRates)
    .join("rect")
    .attr("x", margin.left)
    .attr("y", d => y(d.municipality))
    .attr("width", d => x(d.rate) - margin.left)
    .attr("height", y.bandwidth());

  bars.append("title")
    .text(d =>
      `${d.municipality}\n` +
      `Population (2025): ${d3.format(",")(d.population)}\n` +
      `Distinct recorded seizure cases: ${d.cases}\n` +
      `Rate: ${d.rate.toFixed(1)} per 100,000 residents`
    );

  municipalitySvg.selectAll(".municipality-rate-label")
    .data(municipalityRates)
    .join("text")
    .attr("class", "municipality-rate-label")
    .attr("x", d => x(d.rate) + 6)
    .attr("y", d => y(d.municipality) + y.bandwidth() / 2)
    .attr("dominant-baseline", "middle")
    .attr("font-size", "10px")
    .text(d => d.rate.toFixed(1));
}

function drawSouthPlainfield(rows, popRows) {
  if (!rows || !popRows) return;
  const ACCENT = "#9ccf7e", MUTED = "#5a6b66";
  const HL = "South Plainfield";

  // population lookup (2025 estimate)
  const pop = new Map(popRows.map(d => [
   String(d["Municipality Key"]).trim(),
+String(d.Population).replace(/,/g, "")
  ]));

  // distinct Unique Case ID by municipality and year
  const cases = d3.rollup(
    rows.filter(d => d.year === 2024 || d.year === 2025),
    v => new Set(v.map(d => d["Unique Case ID"])).size,
    d => String(d["Municipality Key"]).trim(),
    d => d.year
  );

  const data = [];
  for (const [key, byYear] of cases) {
    const p = pop.get(key);
    if (!p || p >= 50000) continue;
    const c24 = byYear.get(2024) || 0, c25 = byYear.get(2025) || 0;
    data.push({
      key, p, c24, c25,
      r24: c24 / p * 1e5, r25: c25 / p * 1e5
    });
  }
  // same rule as your 2025 chart: >=10 cases in 2025; top 12 by 2025 rate
  // South Plainfield is always included
let top = data.filter(d => d.c25 >= 10 && !d.key.includes("Atlantic City"))
    .sort((a, b) => b.r25 - a.r25).slice(0, 12);
  if (!top.some(d => d.key.includes(HL))) {
    const sp = data.find(d => d.key.includes(HL));
    if (sp) top.push(sp);
  }
  top.sort((a, b) => b.r25 - a.r25);

  // layout
  const m = { top: 30, right: 30, bottom: 40, left: 170 };
  const w = 800, rowH = 30;
  const h = m.top + m.bottom + rowH * top.length;

  d3.select("#sp-compare").selectAll("*").remove();
  const svg = d3.select("#sp-compare").append("svg")
    .attr("viewBox", `0 0 ${w} ${h}`);

  const x = d3.scaleLinear()
    .domain([0, d3.max(top, d => Math.max(d.r24, d.r25)) * 1.05])
    .range([m.left, w - m.right]);
  const y = d3.scaleBand()
    .domain(top.map(d => d.key)).range([m.top, h - m.bottom]).padding(0.4);

  svg.append("g").attr("transform", `translate(0,${h - m.bottom})`)
    .call(d3.axisBottom(x).ticks(6))
    .call(g => g.selectAll("text").attr("fill", "#9aa"))
    .call(g => g.selectAll("line,path").attr("stroke", "#444"));
  svg.append("text").attr("x", w - m.right).attr("y", h - 6)
    .attr("text-anchor", "end").text("Cases per 100,000 residents");

  const row = svg.selectAll("g.row").data(top).join("g")
    .attr("class", d => d.key.includes(HL) ? "row sp" : "row")
    .attr("transform", d => `translate(0,${y(d.key) + y.bandwidth() / 2})`);

    const col = d => MUTED;

  row.append("line")
    .attr("x1", d => x(d.r24)).attr("x2", d => x(d.r25))
    .attr("stroke", col).attr("stroke-width", 2);

  // 2024 = hollow, 2025 = filled
  row.append("circle").attr("cx", d => x(d.r24)).attr("r", 5)
    .attr("fill", "#000").attr("stroke", col).attr("stroke-width", 2);
  row.append("circle").attr("cx", d => x(d.r25)).attr("r", 5)
  .attr("class", "y25")
  .attr("fill", col);

  row.append("text").attr("x", m.left - 10).attr("dy", "0.32em")
    .attr("text-anchor", "end").text(d => d.key);

  row.append("title").text(d =>
    `${d.key}\nPopulation (2025 est.): ${d3.format(",")(d.p)}\n` +
    `2024: ${d.c24} cases → ${d.r24.toFixed(1)} per 100k\n` +
    `2025: ${d.c25} cases → ${d.r25.toFixed(1)} per 100k`);

  // legend
  svg.append("circle").attr("cx", m.left).attr("cy", 12).attr("r", 5)
    .attr("fill", "#000").attr("stroke", "#9aa").attr("stroke-width", 2);
  svg.append("text").attr("x", m.left + 12).attr("y", 16).text("2024");
  svg.append("circle").attr("cx", m.left + 70).attr("cy", 12).attr("r", 5)
    .attr("fill", "#9aa");
  svg.append("text").attr("x", m.left + 82).attr("y", 16).text("2025");

   setSpStep(spStep);
}

let spStep = 0;

function setSpStep(n) {
  spStep = n;
  d3.selectAll("#sp-compare .sp").classed("on", n >= 1);
  d3.selectAll("#sp-compare .row:not(.sp)").classed("dim", n === 2);
  d3.selectAll("#sp-section .step")
    .classed("active", function () { return +this.dataset.step === n; });
}

const stepObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) setSpStep(+e.target.dataset.step);
  });
}, { rootMargin: "-50% 0px -50% 0px" });

document.querySelectorAll("#sp-section .step")
  .forEach(el => stepObserver.observe(el));

  let mapMax = null;

function drawCountyMap(filteredData) {
  if (typeof njCounties === "undefined") return;

  const clean = s => String(s).replace(/ County$/i, "").trim().toLowerCase();
  const byCounty = rows => d3.rollup(
    rows.filter(d => d["County"] && d["County"] !== "State or Other Agency"),
    v => d3.sum(v, d => d.value),
    d => clean(d["County"])
  );
  const totals = byCounty(filteredData);

  // fixed scale: largest single-year county total, and largest all-years total
  if (mapMax === null) {
    mapMax = {
      year: d3.max(
        d3.group(forfeitureData.filter(d => Number.isFinite(d.year)), d => d.year).values(),
        rows => d3.max(byCounty(rows).values())
      ),
      all: d3.max(byCounty(forfeitureData).values())
    };
  }
  const multi = new Set(filteredData.map(d => d.year)).size > 1;

  const w = 500, h = 650;
  const svg = d3.select("#county-map").attr("viewBox", `0 0 ${w} ${h}`);
  const path = d3.geoPath(d3.geoIdentity().reflectY(true).fitSize([w, h], njCounties));
  const op = d3.scaleSqrt()
    .domain([0, multi ? mapMax.all : mapMax.year])
    .range([0.03, 0.75]).clamp(true);
  const val = d => totals.get(clean(d.properties.NAME)) || 0;

  const paths = svg.selectAll("path").data(njCounties.features)
    .join(enter => enter.append("path").attr("fill-opacity", 0))
    .attr("d", path)
    .attr("fill", "#9ccf7e")
    .attr("stroke", "#9ccf7e")
    .attr("stroke-opacity", 0.45)
    .attr("stroke-width", 0.6);

  paths.transition().duration(600).attr("fill-opacity", d => op(val(d)));

  paths.selectAll("title").data(d => [d]).join("title")
    .text(d => `${d.properties.NAME}\nApproximate seized value: ${d3.format("$,.0f")(val(d))}`);
}

let mapTimer = null;
d3.select("#play-map").on("click", function () {
  const btn = this;
  const slider = document.querySelector("#year-slider");
  if (mapTimer) {
    mapTimer.stop(); mapTimer = null;
    btn.textContent = "▶ Play years";
    return;
  }
  btn.textContent = "■ Stop";
  slider.value = slider.min;
  slider.dispatchEvent(new Event("input"));
  mapTimer = d3.interval(() => {
    if (+slider.value >= +slider.max) {
      mapTimer.stop(); mapTimer = null;
      btn.textContent = "▶ Play years";
      return;
    }
    slider.value = +slider.value + 1;
    slider.dispatchEvent(new Event("input"));
  }, 1500);
});

const CASE_HIGH = 10000;
let caseStep = 0;

function setCaseStep(n) {
  caseStep = n;
  const GREEN = "#9ccf7e", GRAY = "#5f6358";
  const isHigh = d => d.value >= CASE_HIGH;

  d3.selectAll("#case-chart .dot").transition().duration(500)
    .attr("fill", function (d) {
      if (n === 1) return GREEN;
      if (n === 2) return this.dataset.color;
      if (n >= 3) return isHigh(d) ? GREEN : GRAY;
      return GRAY;
    })
    .attr("opacity", d => (n >= 3 && !isHigh(d)) ? 0.2 : 0.8);

  d3.selectAll("#case-chart .case-legend").classed("on", n === 2);
  d3.select("#case-high-count")
    .text(d3.selectAll("#case-chart .dot").filter(isHigh).size());
  d3.selectAll("#case-scrolly .step")
    .classed("active", function () { return +this.dataset.step === n; });
}

const caseObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) setCaseStep(+e.target.dataset.step);
  });
}, { rootMargin: "-50% 0px -50% 0px" });

document.querySelectorAll("#case-scrolly .step")
  .forEach(el => caseObserver.observe(el));

  function drawPictogram(items) {
  const svg = d3.select("#pictogram");
  svg.selectAll("*").remove();

  const HAS_ICON = new Set(["Currency","Vehicle","Jewelry","Real Estate","Bank Account",
    "Cryptocurrency","Gift Card","Boat","Electronics","Computer Equipment","Clothing"]);
  const iconId = c => HAS_ICON.has(c) ? "#ic-" + c.replace(/ /g, "-") : "#ic-default";

  const groups = d3.groups(items, d => d["Category"] || "Other")
    .map(([cat, rows]) => ({
      cat,
      rows: rows.slice().sort((a, b) => b.value - a.value),
      total: d3.sum(rows, d => d.value)
    }))
    .sort((a, b) => b.rows.length - a.rows.length);

  const size = 20, gap = 5, perRow = 28, labelW = 190, pad = 22;
  let y = 10;
  groups.forEach(g => {
    g.y = y;
    y += Math.ceil(g.rows.length / perRow) * (size + gap) + pad;
  });
  svg.attr("viewBox", `0 0 ${labelW + perRow * (size + gap) + 10} ${y}`);

  const row = svg.selectAll("g.pg").data(groups).join("g")
    .attr("class", "pg")
    .attr("transform", d => `translate(0,${d.y})`);

  row.append("text").attr("y", 14).attr("font-size", "13px").attr("fill", "#b8b4a0")
    .text(d => d.cat);
  row.append("text").attr("y", 30).attr("font-size", "10px").attr("fill", "#5f6358")
    .text(d => `${d.rows.length} items · ${d3.format("$,.0f")(d.total)}`);

  row.selectAll("g.ic").data(d => d.rows).join("g")
    .attr("class", "ic")
    .attr("transform", (d, i) =>
      `translate(${labelW + (i % perRow) * (size + gap)},${Math.floor(i / perRow) * (size + gap)})`)
    .each(function (d) {
      const g = d3.select(this);
      g.append("title").text(
        `${d["Category"]}\nApproximate value: ${d3.format("$,.0f")(d.value)}\n` +
        `Seizure year: ${d.year}\nItem ID: ${d["Unique Item ID"]}`);
      g.append("use")
        .attr("href", iconId(d["Category"]))
        .attr("width", size).attr("height", size)
        .attr("fill", "none").attr("stroke", "#9ccf7e")
        .attr("stroke-width", 1.6)
        .attr("stroke-linecap", "round").attr("stroke-linejoin", "round")
        .attr("opacity", 0.85);
    });
}

[["#chart",700,420],["#year-chart",700,350],["#county-chart",700,620],["#county-rate-chart",700,620]]
  .forEach(([s, w, h]) => document.querySelector(s)
    ?.setAttribute("viewBox", `0 0 ${w} ${h}`));

    function drawReturnMatch(noMatch, found) {
  const w = 700, h = 80, total = noMatch + found;
  const svg = d3.select("#return-match-chart").attr("viewBox", `0 0 ${w} ${h}`);
  svg.selectAll("*").remove();
  const x = d3.scaleLinear().domain([0, total]).range([0, w]);
  const pct = n => d3.format(".1f")(n / total * 100) + "%";

  const parts = [
    { n: noMatch, x0: 0, color: "#9ccf7e", label: "No matching return record", anchor: "start", lx: 0 },
    { n: found, x0: noMatch, color: "#5f6358", label: "Matching return record found", anchor: "end", lx: w }
  ];

  svg.selectAll("rect").data(parts).join("rect")
    .attr("x", d => x(d.x0)).attr("y", 34)
    .attr("width", d => x(d.n)).attr("height", 28)
    .style("fill", d => d.color).style("fill-opacity", 0.8)
    .append("title").text(d => `${d.label}: ${d.n} unique items (${pct(d.n)})`);

  svg.selectAll("text").data(parts).join("text")
    .attr("x", d => d.lx).attr("y", 24)
    .attr("text-anchor", d => d.anchor)
    .attr("font-size", "13px").attr("fill", "#b8b4a0")
    .text(d => `${d.n} (${pct(d.n)}) ${d.label.toLowerCase()}`);
}