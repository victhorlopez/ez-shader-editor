// Google Analytics, only for who accepts it. All the pages of the site load this file: nothing of Google is asked for before that.
//
// The answer is for the whole site, and it is asked again after a year. Any element with `data-cookies` opens the question again.
(() => {
    const id = 'G-TDDP7WC326';
    const key = 'nodeshaders.cookies';
    const duration = 365 * 24 * 60 * 60 * 1000;
    const is_site = location.hostname === 'nodeshaders.com'; // the copies, the tests and who works on the editor are not counted
    let bar = null;

    // true, false, or null without an answer
    function getAnswer() {
        try {
            const { accepted, time } = JSON.parse(localStorage.getItem(key));
            return typeof accepted === 'boolean' && Date.now() - time < duration ? accepted : null;
        } catch {
            return null;
        }
    }

    function start() {
        window[`ga-disable-${id}`] = false;
        if (!is_site || window.dataLayer) return;
        window.dataLayer = [];
        window.gtag = function () { window.dataLayer.push(arguments); }; // it only understands `arguments`
        window.gtag('js', new Date());
        window.gtag('config', id);
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
        document.head.append(script);
    }

    function stop() {
        window[`ga-disable-${id}`] = true; // for the page that is open
        for (const cookie of document.cookie.split(';')) {
            const name = cookie.split('=')[0].trim();
            if (!/^_ga(_|$)/.test(name)) continue;
            for (const domain of ['', `; domain=${location.hostname}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
        }
    }

    function answer(accepted) {
        try {
            localStorage.setItem(key, JSON.stringify({ accepted, time: Date.now() }));
        } catch { /* it is asked again in the next page */ }
        bar.remove();
        bar = null;
        if (accepted) start();
        else stop();
    }

    function ask() {
        if (bar) return;
        bar = document.createElement('div');
        bar.id = 'cookies';
        const root = bar.attachShadow({ mode: 'open' }); // the styles of each page do not change it
        root.innerHTML = `
            <style>
                section { position: fixed; z-index: 100000; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); box-sizing: border-box; max-width: 620px; margin: 0 auto; padding: 14px 16px;
                    display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; border: 1px solid #33363e; border-radius: 10px; background: #1a1b1f; color: #dfe1e7; font: 14px/1.5 'Geist Variable', system-ui, sans-serif; box-shadow: 0 4px 20px #0008; }
                p { flex: 1 1 300px; margin: 0; }
                a { color: inherit; }
                div { display: flex; flex: 1 0 200px; gap: 10px; }
                button { flex: 1; min-height: 40px; padding: 0 16px; border: 0; border-radius: 6px; background: #33363e; color: #f5f6f8; font: inherit; cursor: pointer; }
                button:hover { background: #454954; }
                :focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
            </style>
            <section aria-label="Cookies">
                <p>Can we use the cookies of Google Analytics, to know how many people use this site? <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">What Google does with them</a></p>
                <div><button type="button" id="reject">Reject</button><button type="button" id="accept">Accept</button></div>
            </section>`;
        root.getElementById('reject').addEventListener('click', () => answer(false));
        root.getElementById('accept').addEventListener('click', () => answer(true));
        document.body.append(bar);
    }

    window.askCookies = () => {
        ask();
        bar.shadowRoot.getElementById('reject').focus();
    };
    document.addEventListener('click', (event) => {
        if (!event.target.closest?.('[data-cookies]')) return;
        event.preventDefault();
        window.askCookies();
    });

    if (getAnswer()) start();
    else if (is_site && getAnswer() === null) ask();
})();
