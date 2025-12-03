// --- CONFIGURATION ---
// !! REPLACE THIS with your actual published Google Sheet CSV link !!
const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSosfBP3StMyRUzwI0tUZPsLjPVH1zePCz8gZbTMOzjOvnonbmNCoy5VT46UxO0qdqb-Wm9EqTpXp8y/pub?gid=1821844079&single=true&output=csv'; 
const STATION_COLUMN_NAME = 'Station';
const DATE_COLUMN_NAME = 'Date'; 
const REFRESH_INTERVAL_MS = 10000; // CHANGED: 10 seconds = 10,000 milliseconds
// ---------------------

document.addEventListener('DOMContentLoaded', () => {
    // 1. Run the data fetch immediately upon page load
    fetchDataAndBuildInterface();

    // 2. Set the interval to automatically refresh the data every 10 seconds
    console.log(`Setting up data refresh every ${REFRESH_INTERVAL_MS / 1000} seconds.`);
    setInterval(fetchDataAndBuildInterface, REFRESH_INTERVAL_MS);
});

/**
 * Main function to encapsulate the data fetching and parsing logic.
 * This is called on page load and every hour thereafter.
 */
function fetchDataAndBuildInterface() {
    console.log(`[${new Date().toLocaleTimeString()}] Starting data fetch...`);
    fetchAndParseCSV(CSV_URL);
}


/**
 * Determines the CSS class for a table cell based on the rainfall value.
 * (Logic remains the same)
 */
function getRainfallColorClass(value) {
    if (!Number.isFinite(value) || value < 50) { 
        return ''; 
    }
    
    if (value > 200) {
        return 'color-red';
    } 
    else if (value >= 100) { 
        return 'color-orange';
    } 
    else { 
        return 'color-yellow';
    } 
}


/**
 * Fetches and parses the CSV, extracts metadata, cleans data, and builds the table.
 */
function fetchAndParseCSV(url) {
    Papa.parse(url, {
        download: true,       
        header: true,         
        dynamicTyping: false, 
        skipEmptyLines: true, 
        complete: function(results) {
            if (results.errors.length > 0 || !results.data || results.data.length === 0) {
                document.getElementById('data-datetime').textContent = `ERROR: Failed to load data.`;
                return;
            }

            let headers = results.meta.fields;
            let data = results.data;
            let advisoryDate = 'Date not found in sheet';

            // 1. EXTRACT DATE AND CLEAN UP DATA STRUCTURE
            if (headers.includes(DATE_COLUMN_NAME) && data.length > 0) {
                advisoryDate = data[0][DATE_COLUMN_NAME] || advisoryDate;

                headers = headers.filter(h => h !== DATE_COLUMN_NAME);
                data = data.map(row => {
                    delete row[DATE_COLUMN_NAME];
                    
                    // Data Cleaning Loop (for coloring)
                    for (const header of headers) {
                        if (header !== STATION_COLUMN_NAME && header.includes('(mm)')) {
                            let cellValue = row[header];
                            
                            if (cellValue !== null && cellValue !== undefined && cellValue !== "") {
                                // Clean non-numeric characters and parse as float
                                const cleanValue = parseFloat(String(cellValue).replace(/[^\d.]/g, ''));
                                row[header] = isNaN(cleanValue) ? null : cleanValue;
                            } else {
                                row[header] = null; 
                            }
                        }
                    }
                    return row;
                });
            }

            // Update the header with the date from the sheet
            document.getElementById('data-datetime').textContent = advisoryDate;
            
            // Rebuild the entire table
            buildTable(headers, data);
            
            console.log(`[${new Date().toLocaleTimeString()}] Data refreshed successfully.`);
        },
        error: function(error) {
            console.error("Network or Papa Parse Error:", error);
            document.getElementById('data-datetime').textContent = `ERROR: Data load failed.`;
        }
    });
}


/**
 * Builds the HTML table based on the parsed and cleaned data.
 */
function buildTable(headers, data) {
    const table = document.getElementById('rainfall-table');
    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');

    // Clear existing content before rebuilding
    thead.innerHTML = '';
    tbody.innerHTML = '';

    // Create Table Header (<thead>)
    const headerRow = document.createElement('tr');
    headers.forEach(headerText => {
        const th = document.createElement('th');
        th.textContent = headerText;
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);

    // Create Table Body (<tbody>)
    data.forEach(rowData => {
        if (!rowData[STATION_COLUMN_NAME]) {
            return; 
        }

        const tr = document.createElement('tr');
        
        headers.forEach(header => {
            const td = document.createElement('td');
            const cellValue = rowData[header];
            
            td.textContent = (cellValue === null) ? '0' : cellValue;

            // Apply coloring only if it's a rainfall column
            if (header !== STATION_COLUMN_NAME && header.includes('(mm)')) {
                const colorClass = getRainfallColorClass(cellValue);
                if (colorClass) {
                    td.classList.add(colorClass);
                }
            }

            tr.appendChild(td);
        });

        tbody.appendChild(tr);
    });
}