import { useEffect, useState } from 'react';
import { Popup } from './Popup.jsx';

// Shows readme.html, that is a file of the editor
export function About({ onClosed }) {
    const [html, setHtml] = useState('');
    useEffect(() => {
        fetch('readme.html').then((response) => response.text()).then((text) => {
            setHtml(new DOMParser().parseFromString(text, 'text/html').querySelector('body > div').innerHTML);
        }, console.error);
    }, []);
    return <Popup title={'\u00a0'} width={800} height={600} can_maximize onClosed={onClosed}>
        <div className="mt-[40px] h-4/5 w-full" dangerouslySetInnerHTML={{ __html: html }} />
    </Popup>;
}
