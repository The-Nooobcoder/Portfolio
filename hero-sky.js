(() => {
    const track = document.getElementById('hero');
    const about = document.getElementById('about');
    const stage = track.querySelector('.hero-stage');
    const sky = track.querySelector('.hero-sky');
    const sun = document.getElementById('hero-sun');
    const moon = document.getElementById('hero-moon');
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const sectionEntrances = Array.from(document.querySelectorAll('.scroll-reveal'), element => ({
        element,
        offset: 0,
    }));
    const sunrise = 6 * 60;
    const sunset = 18 * 60;
    const midnight = 24 * 60;
    const halfDay = sunset - sunrise;
    let scrollFrame;
    let startingMinute = localMinute();

    function localMinute() {
        const now = new Date();
        return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    }

    function renderSectionEntrances() {
        const viewportHeight = document.documentElement.clientHeight;
        const remainingScroll = Math.max(0, document.documentElement.scrollHeight - viewportHeight - window.scrollY);
        const start = viewportHeight * 0.98;
        const entranceDistance = viewportHeight * 0.24;
        const topPositions = motion.matches
            ? sectionEntrances.map(({ element, offset }) => element.getBoundingClientRect().top - offset)
            : [];

        sectionEntrances.forEach((entrance, index) => {
            let opacity = 1;
            if (motion.matches) {
                const top = topPositions[index];
                const end = Math.max(start - entranceDistance, top - remainingScroll);
                const progress = remainingScroll <= 1
                    ? 1
                    : Math.max(0, Math.min(1, (start - top) / Math.max(1, start - end)));
                opacity = progress * progress * (3 - 2 * progress);
            }
            if (entrance.opacity === opacity) return;
            entrance.opacity = opacity;
            entrance.offset = (1 - opacity) * 24;
            entrance.element.style.setProperty('--section-copy-opacity', opacity);
            entrance.element.style.setProperty('--section-copy-offset', `${entrance.offset}px`);
        });
    }

    function positionMoon(fraction) {
        const elevation = Math.sin(Math.PI * fraction);
        moon.style.setProperty('--x', `${9 + 82 * fraction}%`);
        moon.style.setProperty('--y', `${67 - 53 * elevation}%`);
        moon.style.setProperty('--visibility', Math.min(elevation * 12, 1));
    }

    function positionSun(fraction, twilight) {
        const elevation = Math.sin(Math.PI * fraction);
        const x = `${50 + 72 * (fraction - 0.5)}%`;
        const y = `${67 - 53 * elevation}%`;
        const visibility = Math.max(0, Math.min(1, (fraction + 0.16) / 0.08, (1.16 - fraction) / 0.08));
        sun.style.setProperty('--x', x);
        sun.style.setProperty('--y', y);
        sun.style.setProperty('--visibility', visibility);
        sun.style.setProperty('--solar-warmth', twilight * 0.37);
        sky.style.setProperty('--sun-x', x);
        sky.style.setProperty('--sun-y', y);
        return visibility;
    }

    function renderOrbit() {
        scrollFrame = undefined;
        const bounds = track.getBoundingClientRect();
        const stageHeight = stage.offsetHeight;
        const travel = Math.max(1, bounds.height - stageHeight);
        const progress = motion.matches ? Math.max(0, Math.min(1, -bounds.top / travel)) : 0;
        const copyFadeStart = stageHeight + travel * 0.18;
        const copyFadeDistance = travel * 0.18 + stageHeight * 0.38;
        const copyFade = motion.matches
            ? Math.max(0, Math.min(1, (copyFadeStart - bounds.bottom) / copyFadeDistance))
            : 0;
        const copyBlend = copyFade * copyFade * (3 - 2 * copyFade);
        stage.style.setProperty('--hero-copy-opacity', 1 - copyBlend);
        stage.style.setProperty('--hero-copy-visibility', copyFade === 1 ? 'hidden' : 'visible');
        sky.style.setProperty('--earth-image-opacity', 1 - copyBlend);
        about.style.setProperty('--about-copy-opacity', copyBlend);
        about.style.setProperty('--about-copy-offset', `${(1 - copyBlend) * 24}px`);

        // Keep the starting clock steady through a scroll, then refresh it at the top.
        if (progress === 0) startingMinute = localMinute();
        const transition = Math.min(1, progress / 0.85);
        const easedScroll = transition * transition * (3 - 2 * transition);
        const endingMinute = startingMinute >= sunrise ? midnight : Math.min(sunrise, startingMinute + 90);
        const minute = (startingMinute + (endingMinute - startingMinute) * easedScroll) % midnight;
        const sunProgress = Math.max(-0.16, Math.min(1.16, (minute - sunrise) / halfDay));
        const moonProgress = Math.min(1, ((minute - sunset + midnight) % midnight) / halfDay);
        const daylight = Math.sin(Math.PI * (minute - sunrise) / halfDay);
        const daylightStrength = Math.max(0, daylight);
        const twilight = Math.exp(-Math.pow(daylight / 0.24, 2));

        sky.style.setProperty('--earth-light', 0.32 + daylightStrength * 0.65 + twilight * 0.16);
        sky.style.setProperty('--sunlight', daylightStrength * 0.22);
        sky.style.setProperty('--twilight', twilight * 0.39);
        sky.style.setProperty('--light-x', `${9 + 82 * Math.max(0, Math.min(1, sunProgress))}%`);
        sky.style.setProperty('--orbit-offset', `${easedScroll * 38}px`);
        stage.style.setProperty('--scroll-hint', Math.max(0, 1 - progress * 7));
        const sunVisibility = positionSun(sunProgress, twilight);
        sky.style.setProperty('--solar-halo', daylightStrength * 0.14 + twilight * sunVisibility * 0.12);
        positionMoon(moonProgress);

        const starFade = Math.max(0, Math.min(1, (-daylight - 0.3) / 0.69));
        const starsVisible = starFade > 0;
        sky.style.setProperty('--night-stars', starFade * starFade * (3 - 2 * starFade));
        if (starsVisible !== track.classList.contains('has-night-stars')) {
            track.classList.toggle('has-night-stars', starsVisible);
            track.dispatchEvent(new Event('nightstarschange'));
        }
        renderSectionEntrances();
    }

    function queueRender() {
        if (scrollFrame === undefined) scrollFrame = window.requestAnimationFrame(renderOrbit);
    }

    window.addEventListener('scroll', queueRender, { passive: true });
    window.addEventListener('resize', queueRender);
    window.addEventListener('pageshow', queueRender);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) queueRender();
    });
    motion.addEventListener('change', queueRender);
    window.setInterval(() => {
        if (!document.hidden && (window.scrollY <= 1 || !motion.matches)) queueRender();
    }, 30_000);
    renderOrbit();
})();
