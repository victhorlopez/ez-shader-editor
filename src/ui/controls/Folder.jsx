import { useState } from 'react';

const arrow = 'url(data:image/gif;base64,R0lGODlhBQAFAJEAAP////Pz8////////yH5BAEAAAIALAAAAAAFAAUAAAIIlI+hKgFxoCgAOw==)';

// When it is closed its rows have no height, so only their borders are seen
const closed_rows = '[&_li:not(.title)]:h-0 [&_li:not(.title)]:overflow-hidden [&_li:not(.title)]:border-x-0';

export function Folder({ title, nested, hidden, children }) {
    const [closed, setClosed] = useState(false);
    return <li className={`folder ${nested ? 'pl-[20px]' : ''}`}>
        <div>
            <ul data-closed={closed || undefined} className={`m-0 w-full list-none p-0 ${closed ? closed_rows : ''} ${hidden ? 'hidden' : ''}`}>
                <li className="title -ml-[4px] h-[27px] cursor-pointer overflow-hidden border-b border-line bg-title bg-no-repeat pl-[22px] leading-[27px]"
                    style={{ backgroundImage: arrow, backgroundPosition: '10px 10px' }} onClick={() => setClosed(!closed)}>{title}</li>
                {children}
            </ul>
        </div>
    </li>;
}

// The lists of rows of the panels
export function RowList({ id, className = '', children }) {
    return <div id={id} className={`font-row text-[11px] leading-[normal] text-text ${className}`}>
        <ul className="m-0 w-full list-none p-0">{children}</ul>
    </div>;
}
