// Configuration
const API_URL = '/api/trends';  // Real Google Trends data
// To use demo data, change to: '/api/trends/demo'
// Relative URLs work in both development and production
const MAX_KEYWORDS = 100;
const REFRESH_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// State
let keywords = [];
let chart = null;
let lastFetchTime = null;
let autoRefreshTimer = null;

// DOM Elements
const keywordInput = document.getElementById('keywordInput');
const addKeywordBtn = document.getElementById('addKeywordBtn');
const keywordTags = document.getElementById('keywordTags');
const keywordCount = document.getElementById('keywordCount');
const fetchDataBtn = document.getElementById('fetchDataBtn');
const chartSection = document.getElementById('chartSection');
const loadingOverlay = document.getElementById('loadingOverlay');
const errorMessage = document.getElementById('errorMessage');
const lastUpdate = document.getElementById('lastUpdate');

// Event Listeners
addKeywordBtn.addEventListener('click', addKeyword);
keywordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addKeyword();
});
fetchDataBtn.addEventListener('click', fetchTrendsData);

// Initialize
updateKeywordCount();
loadSavedData();

// Functions
function addKeyword() {
    const keyword = keywordInput.value.trim();

    if (!keyword) {
        showError('Please enter a keyword');
        return;
    }

    if (keywords.includes(keyword)) {
        showError('This keyword is already added');
        return;
    }

    if (keywords.length >= MAX_KEYWORDS) {
        showError(`Maximum ${MAX_KEYWORDS} keywords allowed`);
        return;
    }

    keywords.push(keyword);
    renderKeywordTags();
    updateKeywordCount();
    keywordInput.value = '';
    keywordInput.focus();
    hideError();

    // Enable fetch button if we have keywords
    fetchDataBtn.disabled = keywords.length === 0;
}

function removeKeyword(keyword) {
    keywords = keywords.filter(k => k !== keyword);
    renderKeywordTags();
    updateKeywordCount();
    fetchDataBtn.disabled = keywords.length === 0;
}

function renderKeywordTags() {
    keywordTags.innerHTML = '';

    keywords.forEach(keyword => {
        const tag = document.createElement('div');
        tag.className = 'keyword-tag';
        tag.innerHTML = `
            <span>${keyword}</span>
            <button class="tag-remove" onclick="removeKeywordByText('${keyword.replace(/'/g, "\\'")}')">×</button>
        `;
        keywordTags.appendChild(tag);
    });
}

// Global function for onclick handler
window.removeKeywordByText = function (keyword) {
    removeKeyword(keyword);
};

function updateKeywordCount() {
    keywordCount.textContent = keywords.length;

    // Update count color based on usage
    const percentage = (keywords.length / MAX_KEYWORDS) * 100;
    if (percentage >= 90) {
        keywordCount.style.color = 'hsl(0, 70%, 60%)';
    } else if (percentage >= 70) {
        keywordCount.style.color = 'hsl(40, 80%, 60%)';
    } else {
        keywordCount.style.color = 'var(--text-tertiary)';
    }
}

async function fetchTrendsData() {
    if (keywords.length === 0) {
        showError('Please add at least one keyword');
        return;
    }

    const timeframe = document.querySelector('input[name="timeframe"]:checked').value;

    // Show loading state
    loadingOverlay.style.display = 'flex';
    fetchDataBtn.classList.add('loading');
    hideError();

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                keywords: keywords,
                timeframe: parseInt(timeframe)
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to fetch trends data');
        }

        const result = await response.json();

        if (result.success) {
            renderChart(result.data);
            lastFetchTime = new Date(result.fetched_at);
            updateLastUpdateTime();
            saveData(result);
            setupAutoRefresh();
        } else {
            throw new Error('No data received');
        }

    } catch (error) {
        console.error('Error fetching trends:', error);
        showError(`Error: ${error.message}`);
    } finally {
        loadingOverlay.style.display = 'none';
        fetchDataBtn.classList.remove('loading');
    }
}

function renderChart(data) {
    // Show chart section
    chartSection.style.display = 'block';
    chartSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    // Prepare data for Chart.js
    const datasets = [];
    const colors = generateColors(Object.keys(data).length);

    let allDates = [];

    Object.entries(data).forEach(([keyword, keywordData], index) => {
        if (keywordData.dates && keywordData.values) {
            if (allDates.length === 0) {
                allDates = keywordData.dates;
            }

            datasets.push({
                label: keyword,
                data: keywordData.values,
                borderColor: colors[index],
                backgroundColor: colors[index] + '20',
                borderWidth: 2,
                tension: 0.4,
                fill: false,
                pointRadius: 2,
                pointHoverRadius: 5,
            });
        }
    });

    // Destroy existing chart if it exists
    if (chart) {
        chart.destroy();
    }

    // Create new chart
    const ctx = document.getElementById('trendsChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: allDates,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: 'hsl(0, 0%, 95%)',
                        font: {
                            family: 'Inter',
                            size: 12
                        },
                        padding: 15,
                        usePointStyle: true,
                    }
                },
                tooltip: {
                    backgroundColor: 'hsla(230, 20%, 12%, 0.95)',
                    titleColor: 'hsl(0, 0%, 95%)',
                    bodyColor: 'hsl(0, 0%, 70%)',
                    borderColor: 'hsl(230, 15%, 25%)',
                    borderWidth: 1,
                    padding: 12,
                    displayColors: true,
                    callbacks: {
                        label: function (context) {
                            return `${context.dataset.label}: ${context.parsed.y}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'hsla(230, 15%, 25%, 0.3)',
                    },
                    ticks: {
                        color: 'hsl(0, 0%, 70%)',
                        font: {
                            family: 'Inter',
                            size: 11
                        },
                        maxRotation: 45,
                        minRotation: 45
                    }
                },
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: {
                        color: 'hsla(230, 15%, 25%, 0.3)',
                    },
                    ticks: {
                        color: 'hsl(0, 0%, 70%)',
                        font: {
                            family: 'Inter',
                            size: 11
                        }
                    }
                }
            }
        }
    });
}

function generateColors(count) {
    const colors = [];
    const hueStep = 360 / count;

    for (let i = 0; i < count; i++) {
        const hue = (i * hueStep) % 360;
        colors.push(`hsl(${hue}, 70%, 60%)`);
    }

    return colors;
}

function updateLastUpdateTime() {
    if (lastFetchTime) {
        const timeString = lastFetchTime.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
        lastUpdate.querySelector('.update-time').textContent = timeString;
    }
}

function setupAutoRefresh() {
    // Clear existing timer
    if (autoRefreshTimer) {
        clearTimeout(autoRefreshTimer);
    }

    // Set up new timer for 24 hours
    autoRefreshTimer = setTimeout(() => {
        console.log('Auto-refreshing trends data...');
        fetchTrendsData();
    }, REFRESH_INTERVAL);
}

function saveData(result) {
    const saveData = {
        keywords: keywords,
        lastFetchTime: lastFetchTime.toISOString(),
        chartData: result.data,
        timeframe: result.timeframe
    };
    localStorage.setItem('trendsData', JSON.stringify(saveData));
}

function loadSavedData() {
    const saved = localStorage.getItem('trendsData');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            keywords = data.keywords || [];
            renderKeywordTags();
            updateKeywordCount();
            fetchDataBtn.disabled = keywords.length === 0;

            if (data.lastFetchTime) {
                lastFetchTime = new Date(data.lastFetchTime);
                updateLastUpdateTime();

                // Check if we need to auto-refresh
                const timeSinceLastFetch = Date.now() - lastFetchTime.getTime();
                if (timeSinceLastFetch >= REFRESH_INTERVAL) {
                    // Auto-fetch if it's been more than 24 hours
                    if (keywords.length > 0) {
                        fetchTrendsData();
                    }
                } else {
                    // Render saved chart data
                    if (data.chartData) {
                        renderChart(data.chartData);
                    }
                    // Set up auto-refresh for remaining time
                    const remainingTime = REFRESH_INTERVAL - timeSinceLastFetch;
                    autoRefreshTimer = setTimeout(() => {
                        fetchTrendsData();
                    }, remainingTime);
                }
            }
        } catch (error) {
            console.error('Error loading saved data:', error);
        }
    }
}

function showError(message) {
    errorMessage.style.display = 'block';
    errorMessage.querySelector('.error-text').textContent = message;

    // Auto-hide after 5 seconds
    setTimeout(hideError, 5000);
}

function hideError() {
    errorMessage.style.display = 'none';
}
