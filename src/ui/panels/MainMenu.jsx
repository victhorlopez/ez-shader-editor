import { main_menu } from '../commands.js';
import { Flyout } from '../controls/Flyout.jsx';
import { useCommands } from '../useCommands.js';

const item = 'flex w-full cursor-pointer items-center gap-[10px] border-0 bg-none! bg-transparent px-[14px] py-[8px] text-left font-bar text-[13px] text-light no-underline hover:bg-button! hover:text-bright pointer-coarse:py-[12px]';

// What is not used all the time. In a phone it also has `others`, that have no place in the bar
export function MainMenu({ className, others = [] }) {
    const commands = useCommands([...main_menu, ...others]);
    return <Flyout id="main_menu" icon="fa-bars" title="Menu" className={className}>
        {(close) => <div className="w-[210px] py-[5px]">
            {commands.map(({ id, label, title, icon, href, target, is_on, run }) => {
                const Item = href ? 'a' : 'button';
                return <Item key={id} id={id} type={href ? undefined : 'button'} href={href} target={target} title={title} aria-pressed={is_on} className={item}
                    onClick={(event) => { run?.(event); close(); }}>
                    <i className={`fa fa-fw ${icon}`} /><span className="grow">{label}</span>{is_on && <i className="fa fa-check text-accent" />}
                </Item>;
            })}
        </div>}
    </Flyout>;
}
