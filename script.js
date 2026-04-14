document.addEventListener('DOMContentLoaded', () => {
    // State
    let mode = 'wake';
    let sleepChart = null;

    // DOM Elements
    const toggleBtns = document.querySelectorAll('.toggle-btn');
    const timeInput = document.getElementById('time-input');
    const onsetRange = document.getElementById('onset-range');
    const onsetVal = document.getElementById('onset-val');
    const resultGrid = document.getElementById('result-grid');
    const timeLabel = document.getElementById('main-time-label');
    const currentTimeBtn = document.getElementById('current-time-btn');
    const napBtns = document.querySelectorAll('.nap-btn');
    const napResult = document.getElementById('nap-result');
    const downloadBtn = document.getElementById('download-btn');
    
    // Advanced collapse
    const expandBtn = document.getElementById('expand-chart');
    const analysisContent = document.getElementById('analysis-content');

    // Initialize
    calculateAll();

    // Event Listeners for Live Update
    timeInput.addEventListener('input', calculateAll);
    
    onsetRange.addEventListener('input', (e) => {
        onsetVal.textContent = e.target.value + 'ph';
        calculateAll();
    });

    toggleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            toggleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            mode = btn.dataset.mode;
            
            // UI Updates based on mode
            if (mode === 'wake') {
                timeLabel.textContent = 'Mục tiêu thức dậy';
                currentTimeBtn.classList.add('hidden');
            } else {
                timeLabel.textContent = 'Mục tiêu đi ngủ';
                currentTimeBtn.classList.remove('hidden');
            }
            
            calculateAll();
        });
    });

    // Current Time Button Logic
    currentTimeBtn.addEventListener('click', () => {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        timeInput.value = `${hours}:${minutes}`;
        calculateAll();
    });

    // Collapse logic
    expandBtn.addEventListener('click', () => {
        analysisContent.classList.toggle('open');
        const icon = expandBtn.querySelector('i');
        if (analysisContent.classList.contains('open')) {
            icon.setAttribute('data-lucide', 'chevron-up');
            setTimeout(updateChart, 50); // Small delay to ensure container size is ready
        } else {
            icon.setAttribute('data-lucide', 'chevron-down');
        }
        lucide.createIcons();
    });

    function calculateAll() {
        const inputTime = timeInput.value;
        const onset = parseInt(onsetRange.value);

        if (!inputTime) return;

        const results = getCycleResults(inputTime, onset, mode);
        renderResults(results);
        updateChart();
    }

    function getCycleResults(timeStr, onset, mode) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        const baseDate = new Date();
        baseDate.setHours(hours, minutes, 0, 0);

        const configs = [
            { id: 4, val: 360, label: 'Chu kỳ 4', meta: 'Ngủ ngắn (6h)', isCycle: true },
            { id: 5, val: 450, label: 'Chu kỳ 5', meta: 'Chuẩn (7.5h)', isCycle: true, best: true },
            { id: 6, val: 540, label: 'Chu kỳ 6', meta: 'Tối ưu (9h)', isCycle: true, best: true },
            { id: 3, val: 270, label: 'Chu kỳ 3', meta: 'Tối thiểu (4.5h)', isCycle: true },
            { id: 'n20', val: 20, label: '20 Phút', meta: 'Power Nap', isCycle: false },
            { id: 'n30', val: 30, label: '30 Phút', meta: 'Long Nap', isCycle: false },
            { id: 1, val: 90, label: 'Chu kỳ 1', meta: 'Phục hồi nhanh', isCycle: true },
            { id: 7, val: 630, label: 'Chu kỳ 7', meta: 'Hồi phục sâu', isCycle: true }
        ];

        return configs.map(cfg => {
            let target = new Date(baseDate);
            if (mode === 'wake') {
                target.setMinutes(target.getMinutes() - cfg.val - onset);
            } else {
                target.setMinutes(target.getMinutes() + cfg.val + onset);
            }

            // Strict 24h formatting
            const h = String(target.getHours()).padStart(2, '0');
            const m = String(target.getMinutes()).padStart(2, '0');

            return {
                ...cfg,
                formattedTime: `${h}:${m}`,
                durationHours: (cfg.val / 60).toFixed(1)
            };
        });
    }

    function renderResults(results) {
        resultGrid.innerHTML = '';
        results.forEach(res => {
            const card = document.createElement('div');
            card.className = `res-card ${res.best ? 'best' : ''}`;
            
            card.innerHTML = `
                <div class="res-header">
                    <span>${res.label}</span>
                    <span>${res.durationHours}H</span>
                </div>
                <div class="res-time">${res.formattedTime}</div>
                <div class="res-meta">${res.meta}</div>
            `;
            resultGrid.appendChild(card);
        });
    }

    function updateChart() {
        const ctx = document.getElementById('sleep-chart').getContext('2d');
        if (sleepChart) sleepChart.destroy();

        const stages = [
            { name: 'N1', duration: 7, color: '#f87171' },
            { name: 'N2', duration: 25, color: '#fbbf24' },
            { name: 'N3', duration: 40, color: '#10b981' },
            { name: 'REM', duration: 18, color: '#818cf8' }
        ];

        const datasets = [];
        for (let i = 0; i < 6; i++) {
            stages.forEach(s => {
                datasets.push({
                    data: [s.duration],
                    backgroundColor: s.color,
                    stack: 'S0'
                });
            });
        }

        sleepChart = new Chart(ctx, {
            type: 'bar',
            data: { labels: ['Tiến trình 24h (Phút)'], datasets: datasets },
            options: {
                indexAxis: 'y',
                plugins: { 
                    legend: { display: false },
                    tooltip: { enabled: false }
                },
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { stacked: true, grid: { color: '#334155' }, ticks: { color: '#94a3b8' } },
                    y: { stacked: true, display: false }
                }
            }
        });
    }

    // Nap advice
    napBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const hours = parseInt(btn.dataset.hours);
            napResult.classList.remove('hidden');
            if (hours <= 6) {
                napResult.textContent = "Bạn nên ngủ bù 20-30 phút trưa nay để hồi phục.";
            } else {
                napResult.textContent = "Bạn đã ngủ đủ giấc, hạn chế ngủ bù để giữ nhịp độ.";
            }
        });
    });

    // Capture
    downloadBtn.addEventListener('click', () => {
        const element = document.body;
        html2canvas(element, { backgroundColor: '#07090e', scale: 2 }).then(canvas => {
            const link = document.createElement('a');
            link.download = `sleep-24h-v5-${Date.now()}.png`;
            link.href = canvas.toDataURL();
            link.click();
        });
    });
});
