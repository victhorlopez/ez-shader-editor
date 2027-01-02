import { ActionRow, Row } from './Row.jsx';
import { CheckField, ChoiceField, ColorField, GraphField, NumberField, SliderField, TextField } from './fields.jsx';

// The control for a property of an object, as src/editor/properties.js describes it. `help` says what it is for
export function PropertyRow({ object, row, help, onChange, onFinish, onPickGraph }) {
    const { name, type, min, max, choices } = row;
    const value = object[name];

    // the ones that are changed at once are also finished
    const change = (value) => {
        onChange(value);
        onFinish?.();
    };

    if (type === 'function') return <ActionRow name={name} onClick={() => value.call(object)} />;
    if (type === 'boolean') return <Row name={name} help={help} onClick={() => change(!value)}><CheckField value={value} onChange={change} /></Row>;
    if (type === 'choice') return <Row name={name} help={help}><ChoiceField value={value} choices={choices} onChange={change} /></Row>;
    if (type === 'graph') return <Row name="graph" help={help}><GraphField value={value} onClick={onPickGraph} /></Row>;
    if (type === 'color') return <Row name={name} help={help}><ColorField value={value} onChange={onChange} /></Row>;
    if (type === 'string') return <Row name={name} help={help}><TextField value={value} onChange={onChange} onFinish={onFinish} /></Row>;
    if (type !== 'number') return null;
    const Field = min !== undefined && max !== undefined ? SliderField : NumberField;
    return <Row name={name} help={help}><Field value={value} initial={row.value} min={min} max={max} onChange={onChange} onFinish={onFinish} /></Row>;
}
