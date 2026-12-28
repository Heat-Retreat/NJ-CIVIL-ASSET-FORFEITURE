const svg = d3.select("#chart")
  .attr("width", 600)
  .attr("height", 400);

d3.select("#csv-file").on("change", function () {
  const file = this.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = function (event) {
    const data = d3.csvParse(event.target.result)
      .filter(d => d["Unique Item ID"]);

      data.forEach(d => {
  d.value = +String(d["Approximate Value"]).replace(/[$,]/g, "") || 0;
  d.year = 2000 + +d["Month of Seized Date"].slice(-2);
});

const years = [...new Set(data.map(d => d.year))]
  .filter(Number.isFinite)
  .sort((a, b) => a - b);

d3.select("#year-slider")
  .attr("min", years[0])
  .attr("max", years[years.length - 1])
  .attr("step", 1)
  .attr("value", years[years.length - 1]);

d3.select("#selected-year")
  .text("Showing: all years");

   const totalValue = d3.sum(data, d => d.value);

    d3.select("#overview-total")
      .text(`Total approximate seized value: ${d3.format("$,.0f")(totalValue)}`);

    d3.select("#data-status")
      .text(`Loaded ${data.length.toLocaleString()} item records.`);

    console.log(data);

    const categoryTotals = d3.rollups(
  data,
  values => d3.sum(values, d => d.value),
  d => d["Category"]
).sort((a, b) => b[1] - a[1]);

console.log(categoryTotals);

svg.selectAll("*").remove();

const margin = { top: 20, right: 30, bottom: 30, left: 140 };
const width = 700;
const height = 420;

svg.attr("width", width).attr("height", height);

const x = d3.scaleLinear()
  .domain([0, d3.max(categoryTotals, d => d[1])])
  .range([margin.left, width - margin.right]);

const y = d3.scaleBand()
  .domain(categoryTotals.map(d => d[0]))
  .range([margin.top, height - margin.bottom])
  .padding(0.2);

  svg.append("text")
  .attr("x", margin.left)
  .attr("y", 16)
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
  .attr("fill", "#3b82a0");

  svg.selectAll(".value-label")
  .data(categoryTotals)
  .join("text")
  .attr("class", "value-label")
  .attr("x", d => x(d[1]) + 6)
  .attr("y", d => y(d[0]) + y.bandwidth() / 2)
  .attr("dominant-baseline", "middle")
  .attr("font-size", "11px")
  .text(d => d3.format("$,.0f")(d[1]));

const yearTotals = d3.rollups(
  data.filter(d => Number.isFinite(d.year)),
  values => d3.sum(values, d => d.value),
  d => d.year
).sort((a, b) => a[0] - b[0]);

const yearSvg = d3.select("#year-chart")
  .attr("width", 700)
  .attr("height", 350);

const yearMargin = { top: 30, right: 30, bottom: 50, left: 90 };
const yearWidth = 700;
const yearHeight = 350;

const yearX = d3.scaleBand()
  .domain(yearTotals.map(d => d[0]))
  .range([yearMargin.left, yearWidth - yearMargin.right])
  .padding(0.2);

const yearY = d3.scaleLinear()
  .domain([0, d3.max(yearTotals, d => d[1])])
  .nice()
  .range([yearHeight - yearMargin.bottom, yearMargin.top]);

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
  .attr("fill", "#3b82a0");

  yearSvg.append("text")
  .attr("x", yearMargin.left)
  .attr("y", 18)
  .attr("font-size", "16px")
  .attr("font-weight", "600")
  .text("Approximate seized value by year");

yearSvg.selectAll(".year-label")
  .data(yearTotals)
  .join("text")
  .attr("class", "year-label")
  .attr("x", d => yearX(d[0]) + yearX.bandwidth() / 2)
  .attr("y", d => yearY(d[1]) - 5)
  .attr("text-anchor", "middle")
  .attr("font-size", "10px")
  .text(d => d3.format("$~s")(d[1]));

  const countyTotals = d3.rollups(
  data.filter(d => d["County"] && d["County"] !== "State or Other Agency"),
  values => d3.sum(values, d => d.value),
  d => d["County"]
).sort((a, b) => b[1] - a[1]);

const countySvg = d3.select("#county-chart")
  .attr("width", 700)
  .attr("height", 620);

const countyMargin = { top: 20, right: 90, bottom: 30, left: 120 };
const countyWidth = 700;
const countyHeight = 620;

const countyX = d3.scaleLinear()
  .domain([0, d3.max(countyTotals, d => d[1])])
  .nice()
  .range([countyMargin.left, countyWidth - countyMargin.right]);

const countyY = d3.scaleBand()
  .domain(countyTotals.map(d => d[0]))
  .range([countyMargin.top, countyHeight - countyMargin.bottom])
  .padding(0.2);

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
  .attr("fill", "#3b82a0");

countySvg.selectAll(".county-label")
  .data(countyTotals)
  .join("text")
  .attr("class", "county-label")
  .attr("x", d => countyX(d[1]) + 5)
  .attr("y", d => countyY(d[0]) + countyY.bandwidth() / 2)
  .attr("dominant-baseline", "middle")
  .attr("font-size", "11px")
  .text(d => d3.format("$~s")(d[1]));

  yearSvg.append("text")
.attr("x", yearMargin.left)
.attr("y", 18)
.attr("font-size", "16px")
.attr("font-weight", "600")
.text("Approximate seized value by year");
yearSvg.selectAll(".year-label")
.data(yearTotals)
.join("text")
.attr("class", "year-label")
.attr("x", d => yearX(d[0]) + yearX.bandwidth() / 2)
.attr("y", d => yearY(d[1]) - 5)
.attr("text-anchor", "middle")
.attr("font-size", "10px")
.text(d => d3.format("$~s")(d[1]));
  
countySvg.append("text")
  .attr("x", countyMargin.left)
  .attr("y", 16)
  .attr("font-size", "16px")
  .attr("font-weight", "600")
  .text("Approximate seized value by county");
  }; // closes reader.onload

  reader.readAsText(file);
}); // closes file-change listener