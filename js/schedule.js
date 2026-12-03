// ===== ГРАФИК БРОНЕЙ — основной сайт (единое ядро) =====
(function () {
    if (!document.getElementById('scheduleWrap') || typeof db === 'undefined' || typeof window.createSvoyakSchedule !== 'function') return;
    window.__siteSchedule = window.createSvoyakSchedule({
        mode: 'site',
        ids: {
            wrap: 'scheduleWrap', date: 'bookingDate', time: 'bookingTime', hours: 'bookingHours',
            label: 'schDate', prev: 'schPrev', next: 'schNext', legend: 'schLegend', chip: 'schChip'
        }
    });
})();