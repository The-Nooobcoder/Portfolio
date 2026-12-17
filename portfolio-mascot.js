(() => {
    const messages = [
        ['hero', 'Welcome aboard', 'Scroll to see the sky change and explore Justin’s work.'],
        ['about', 'Meet Justin', 'Full-stack developer based in Kannur, Kerala.'],
        ['projects', 'Featured project', 'Start with Justin’s work on Medicaid electronic health records.'],
        ['skills', 'Tools of the trade', 'See the technologies Justin works with, including .NET and Angular.'],
        ['certificates', 'Certifications', 'Open a credential to see the full certificate.'],
        ['experience', 'Work experience', 'Follow Justin’s career and the applications he’s helped build.'],
        ['contact', 'Get in touch', 'Reach Justin by email, phone, or LinkedIn.'],
    ].map(([id, title, description]) => {
        const section = document.getElementById(id);
        return { section, heading: section.querySelector('h2'), title, description };
    });
    const guide = document.getElementById('portfolio-guide');
    const toggle = document.getElementById('portfolio-guide-toggle');
    const mascot = toggle.querySelector('.mascot-character');
    const glove = mascot.querySelector('.mascot-glove');
    const jet = mascot.querySelector('.mascot-jet');
    const note = document.getElementById('portfolio-guide-note');
    const title = document.getElementById('portfolio-guide-title');
    const description = document.getElementById('portfolio-guide-description');
    const caseStudyLink = document.getElementById('portfolio-guide-case-study');
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let currentSection = -1;
    let frame;
    let flight;
    let thrust;
    let noteEntrance;
    let greeting;
    let atPageEnd = false;
    let notesEnabled = true;
    let caseStudyOpened = false;

    function updateNoteVisibility() {
        note.hidden = !notesEnabled || caseStudyOpened;
        toggle.setAttribute('aria-expanded', String(!note.hidden));
        toggle.setAttribute('aria-label', note.hidden ? 'Show guide notes' : 'Hide guide notes');
    }

    function wave() {
        if (!motion.matches || typeof glove.animate !== 'function') return;
        greeting?.cancel();
        greeting = glove.animate([
            { rotate: '0deg' },
            { rotate: '-14deg' },
            { rotate: '12deg' },
            { rotate: '-12deg' },
            { rotate: '8deg' },
            { rotate: '0deg' },
        ], { duration: 1100, delay: 170, easing: 'ease-in-out' });
    }

    function positionGuide(heading) {
        let shiftX = 0;
        let shiftY = 0;
        let docked = false;

        if (heading && motion.matches && window.innerWidth >= 1024) {
            const text = document.createRange();
            text.selectNodeContents(heading);
            const bounds = text.getBoundingClientRect();
            const guideWidth = guide.offsetWidth;
            const guideHeight = guide.offsetHeight;
            const inset = parseFloat(getComputedStyle(guide).right);
            const bottom = parseFloat(getComputedStyle(guide).bottom);
            const cornerLeft = window.innerWidth - inset - guideWidth;
            const cornerTop = window.innerHeight - bottom - guideHeight;
            const headingCenter = bounds.top + bounds.height / 2;
            const dockLeft = bounds.right + 24;

            if (headingCenter >= 112 && headingCenter <= window.innerHeight * 0.66
                && dockLeft <= cornerLeft) {
                docked = true;
                shiftX = dockLeft - cornerLeft;
                shiftY = headingCenter - guideHeight / 2 - cornerTop;
            }
        }

        guide.classList.toggle('is-docked', docked);
        guide.style.setProperty('--guide-x', `${shiftX}px`);
        guide.style.setProperty('--guide-y', `${shiftY}px`);
    }

    function fly(movingForward, landing) {
        const currentPose = getComputedStyle(mascot).transform;
        const lift = Math.min(window.innerHeight * 0.07, 52);
        const sweep = Math.min(window.innerWidth * 0.06, 48);
        const tilt = movingForward ? -11 : 11;
        const duration = landing ? 660 : 950;
        flight?.cancel();
        thrust?.cancel();
        greeting?.cancel();
        guide.classList.remove('is-seated');

        const nextFlight = mascot.animate([
            { transform: currentPose },
            { transform: `translate(${-sweep}px, ${-lift}px) rotate(${tilt}deg)`, offset: 0.48 },
            { transform: 'translate(0, 0) rotate(0)' },
        ], { duration, easing: 'cubic-bezier(0.33, 0, 0.25, 1)' });
        flight = nextFlight;
        thrust = jet.animate([
            { scale: '0.9 0.72', filter: 'brightness(1)', opacity: 0.65 },
            { scale: '1.18 1.8', filter: 'brightness(1.6) drop-shadow(0 0 5px #62dfff)', opacity: 1, offset: 0.16 },
            { scale: '1 1.15', filter: 'brightness(1.22)', opacity: 0.88, offset: 0.58 },
            { scale: '0.9 0.72', filter: 'brightness(1)', opacity: landing ? 0 : 0.65 },
        ], { duration, easing: 'ease-out' });
        nextFlight.onfinish = () => {
            if (flight !== nextFlight) return;
            flight = undefined;
            if (landing) {
                guide.classList.add('is-seated');
            } else {
                wave();
            }
        };
    }

    function showCurrentSection() {
        frame = undefined;
        const wasAtPageEnd = atPageEnd;
        const pageBottom = document.documentElement.scrollHeight - window.innerHeight;
        atPageEnd = pageBottom > 0 && window.scrollY >= pageBottom - 20;
        const changedLanding = atPageEnd !== wasAtPageEnd;
        const readingLine = window.innerHeight * 0.58;
        const index = Math.max(0, messages.findLastIndex(({ section }) =>
            section.getBoundingClientRect().top <= readingLine));
        const { section, heading, title: sectionTitle, description: sectionDescription } = messages[index];
        const movingForward = index > currentSection;
        const hasPreviousSection = currentSection >= 0;
        const changedSection = index !== currentSection;
        currentSection = index;
        if (changedSection) {
            caseStudyOpened = false;
            title.textContent = sectionTitle;
            description.textContent = sectionDescription;
            caseStudyLink.hidden = section.id !== 'projects';
            updateNoteVisibility();
        }
        positionGuide(atPageEnd ? null : heading);
        if (!motion.matches || !hasPreviousSection || typeof mascot.animate !== 'function') {
            guide.classList.toggle('is-seated', atPageEnd);
            return;
        }
        if (!changedLanding && (!changedSection || atPageEnd)) return;

        fly(movingForward, atPageEnd);
        noteEntrance?.cancel();
        if (changedSection && !note.hidden) {
            noteEntrance = note.animate(
                [{ opacity: 0, translate: '0 7px' }, { opacity: 1, translate: '0 0' }],
                { duration: 330, delay: 680, easing: 'ease-out', fill: 'backwards' },
            );
        }
    }

    function scheduleUpdate() {
        if (frame === undefined) frame = window.requestAnimationFrame(showCurrentSection);
    }

    toggle.addEventListener('click', () => {
        notesEnabled = note.hidden;
        caseStudyOpened = false;
        updateNoteVisibility();
        if (!flight && !atPageEnd) wave();
        scheduleUpdate();
    });
    caseStudyLink.addEventListener('click', () => {
        caseStudyOpened = true;
        updateNoteVisibility();
        scheduleUpdate();
    });
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('pageshow', scheduleUpdate);
    motion.addEventListener('change', () => {
        if (!motion.matches) {
            flight?.cancel();
            flight = undefined;
            thrust?.cancel();
            noteEntrance?.cancel();
            greeting?.cancel();
        }
        scheduleUpdate();
    });
    guide.hidden = false;
    showCurrentSection();
})();
