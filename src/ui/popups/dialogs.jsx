import { Popup } from './Popup.jsx';

function Message({ children }) {
    return <div className="absolute inset-x-0 top-[46%] max-h-full -translate-y-1/2 px-[10px] text-center">{children}</div>;
}

export function Alert({ message, onClosed }) {
    return <Popup title="Notification" width={450} height={220} modal onClosed={onClosed} footer={(close) => <button autoFocus onClick={close}>Ok</button>}>
        <Message>{message}</Message>
    </Popup>;
}

export function Confirm({ message, onYes, onClosed }) {
    return <Popup title="Confirmation" width={450} height={220} modal onClosed={onClosed} footer={(close) => <>
        <button onClick={() => { close(); onYes(); }}>Yes</button>
        <button autoFocus onClick={close}>No</button>
    </>}>
        <Message>{message}</Message>
    </Popup>;
}
