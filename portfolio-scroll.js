(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let frame;
    let target;
    let position;
    let lastTime;
    let lastScroll;

    function stop() {
        if (frame !== undefined) window.cancelAnimationFrame(frame);
        frame = undefined;
    }

    function advance(now) {
        // Leave native navigation alone if it has moved the page independently.
        if (Math.abs(window.scrollY - lastScroll) > 2) {
            stop();
            return;
        }
        const elapsed = Math.min(32, now - lastTime);
        lastTime = now;
        const distance = target - position;
        const limit = window.innerHeight * 1.25 * elapsed / 1000;
        const step = Math.sign(distance) * Math.min(Math.abs(distance) * (1 - Math.exp(-elapsed / 95)), limit);
        const finished = Math.abs(distance) < 0.75;
        position = finished ? target : position + step;
        window.scrollTo({ top: position, behavior: 'instant' });
        lastScroll = window.scrollY;
        frame = finished ? undefined : window.requestAnimationFrame(advance);
    }

    window.addEventListener('wheel', event => {
        if (!motion.matches || event.defaultPrevented || !event.cancelable
            || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)
            || document.querySelector('dialog[open]')) return;

        const current = window.scrollY;
        const viewport = window.innerHeight;
        const maximum = Math.max(0, document.documentElement.scrollHeight - viewport);
        const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
            : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? viewport : 1;
        const delta = event.deltaY * unit * 0.7;
        if ((current <= 0 && delta < 0) || (current >= maximum && delta > 0)) return;

        event.preventDefault();
        if (frame === undefined || Math.abs(current - lastScroll) > 2) {
            stop();
            target = position = lastScroll = current;
            lastTime = performance.now();
            frame = window.requestAnimationFrame(advance);
        }
        if (Math.sign(target - current) !== Math.sign(delta)) target = current;
        const lead = viewport * 0.36;
        target = Math.max(0, Math.min(maximum, current + lead, Math.max(current - lead, target + delta)));
    }, { passive: false });

    window.addEventListener('keydown', stop);
    window.addEventListener('pointerdown', stop);
    motion.addEventListener('change', stop);
})();
