import { useEffect, useState } from 'react';
import { Popup } from './Popup.jsx';

// Shows the text of about.html, that is also a page for the search engines
export function About({ onClosed }) {
    const [html, setHtml] = useState('');
    useEffect(() => {
        fetch('about.html').then((response) => response.text()).then((text) => {
            setHtml(new DOMParser().parseFromString(text, 'text/html').querySelector('main').innerHTML);
        }, console.error);
    }, []);
    return <Popup title="About" width={800} height={600} can_maximize onClosed={onClosed}>
        <div className="px-[24px] pt-[14px] pb-[30px]"><div className="article" dangerouslySetInnerHTML={{ __html: html }} /></div>
    </Popup>;
}
