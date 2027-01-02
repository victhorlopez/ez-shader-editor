import { main_menu } from '../commands.js';
import { Flyout } from '../controls/Flyout.jsx';
import { Icon } from '../controls/Icon.jsx';
import { useCommands } from '../useCommands.js';

const item = 'flex w-full cursor-pointer items-center gap-[11px] rounded-control px-[10px] py-[7px] text-left text-light no-underline hover:bg-hover hover:text-bright pointer-coarse:py-[12px]';

// What is not used all the time. In a phone it also has `others`, that have no place in the bar
export function MainMenu({ className, others = [] }) {
    const commands = useCommands([...main_menu, ...others]);
    return <Flyout id="main_menu" icon="menu" title="Menu" className={className}>
        {(close) => <div className="w-[210px] p-[6px]">
            {commands.map(({ id, label, title, icon, href, target, is_on, run }) => {
                const Item = href ? 'a' : 'button';
                return <Item key={id} id={id} type={href ? undefined : 'button'} href={href} target={target} title={title} aria-pressed={is_on} className={item}
                    onClick={(event) => { run?.(event); close(); }}>
                    <Icon name={icon} className="text-text" /><span className="grow">{label}</span>{is_on && <Icon name="check" size={14} className="text-accent" />}
                </Item>;
            })}
        </div>}
    </Flyout>;
}
