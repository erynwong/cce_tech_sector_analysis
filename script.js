// graph aestheics 
Chart.defaults.font.family = 'monospace'
Chart.defaults.font.weight = 'bolder';
const palette = [
    '#ad2a2a',
    '#c61120',
    '#cf5314',
    '#e88c3b',
    '#e8bd3b',
    '#cdc961',
    '#96cc33',
    '#21a51a',
    '#377d34',
    '#45c496',
    '#17a2b8',
    '#83abec',
    '#4da3ee',
    '#2958b6',
    '#5c38dc',
    '#7f3fd8',
    '#9b59b6',
    '#b659ad',
    '#db7bbe',
    '#eaa7c9',
];

// possible indicators
const indicators = [
    { column: 'rd_fte', label: 'R&D Full-time Researchers' },
    { column: 'rd_hc', label: 'R&D Headcount' },
    { column: 'gerd', label: 'GERD' },
    { column: 'ict_sv', label: 'ICT_SV' },
    { column: 'ict_sp', label: 'ICT_SP' },
    { column: 'ict_gp', label: 'ICT_GP' }

];

// assign colors
const colorFor = name => {
    const names = [...document.querySelectorAll('#name-list input')].map(box => box.value);
    return palette[names.indexOf(name) % palette.length];
};

let allData = [];
const isoFor = name => allData.find(row => row.name === name)?.iso || name;

// parse and filter data
async function loadData(filePath) {
    const response = await fetch(filePath);
    if (!response.ok) throw new Error(`Could not load ${filePath} (${response.status})`); // testing
    const result = Papa.parse(await response.text(), {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        transformHeader: h => h.trim().toLowerCase()
    });
    return result.data
        .filter(row => row.name != null && row.year != null)
        .map(row => ({ ...row, name: String(row.name).trim(), year: Number(row.year), iso: String(row.a2 ?? '').trim() }));
}

// filter list
function buildNameList(names) {
    names.forEach((name, i) => {
        const label = document.createElement('label');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.value = name;
        box.checked = i === 0;
        label.append(box, ' ' + name);
        document.getElementById('name-list').append(label);
    });
}

// chart customization
function buildCharts() {
    indicators.forEach(indicator => {
        const box = document.createElement('div');
        box.className = 'chart-box';
        const canvas = document.createElement('canvas');
        box.append(canvas);
        document.getElementById('charts').append(box);

        indicator.chart = new Chart(canvas, {
            type: 'line',
            data: { labels: [], datasets: [] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'nearest', intersect: false },
                plugins: {
                    title: {
                        display: true,
                        text: `${indicator.label} By Year`,
                        color: '#1c1c1c',
                        font: { size: 15 }
                    },
                    legend: { position: 'right', labels: { boxWidth: 12 } },

                },
                scales: {
                    x: { title: { display: true, text: 'Year' } },
                    y: { title: { display: true, text: indicator.label } }
                },

            }
        });
    });
}

function makeLine(label, data, color) {
    return { label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 1, spanGaps: true };
}

// apply charts to all indicators
function updateCharts() {
    const checked = [...document.querySelectorAll('#name-list input:checked')].map(box => box.value);
    const isTotal = document.getElementById('total-toggle').checked;

    indicators.forEach(({ column, chart }) => {
        const rows = allData.filter(row => checked.includes(row.name) && Number.isFinite(row[column]));
        const years = [...new Set(rows.map(row => row.year))].sort((a, b) => a - b);

        const datasets = isTotal
            ? [makeLine('Combined total', years.map(year => rows
                .filter(row => row.year === year)
                .reduce((sum, row) => sum + row[column], 0)), '#45c496')]
            : checked.map(name => {
                const byYear = new Map(rows.filter(row => row.name === name).map(row => [row.year, row[column]]));
                return makeLine(isoFor(name), years.map(year => byYear.get(year) ?? null), colorFor(name));
            });

        chart.data = { labels: years, datasets };
        chart.update();
    });
}

async function init() {
    allData = await loadData('full.csv');
    if (!allData.length) throw new Error('No usable rows. Check for name and year columns.');

    buildNameList([...new Set(allData.map(row => row.name))].sort());
    buildCharts();

    const setAll = value => {
        document.querySelectorAll('#name-list input').forEach(box => box.checked = value);
        updateCharts();
    };
    document.getElementById('select-all').addEventListener('click', () => setAll(true));
    document.getElementById('clear-all').addEventListener('click', () => setAll(false));
    document.getElementById('name-list').addEventListener('change', updateCharts);
    document.getElementById('total-toggle').addEventListener('change', updateCharts);
    updateCharts();
}

init().catch(err => {
    document.getElementById('status').textContent = 'Error: ' + err.message;
    console.error(err);
});