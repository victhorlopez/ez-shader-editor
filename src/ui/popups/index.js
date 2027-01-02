// All the windows, by the name that is given to open() of usePopup. Each one gets its props, and onClosed
import { About } from './About.jsx';
import { AgentSetup } from './AgentSetup.jsx';
import { GraphChooser, MaterialChooser } from './choosers.jsx';
import { Alert, New } from './dialogs.jsx';
import { Download } from './Download.jsx';
import { Export } from './Export.jsx';
import { ImagePicker } from './pickers.jsx';
import { Publish, SignIn } from './Publish.jsx';
import { Save } from './Save.jsx';
import { Share } from './Share.jsx';

export const popups = {
    about: About,
    agent: AgentSetup,
    alert: Alert,
    download: Download,
    export: Export,
    graph: GraphChooser,
    image: ImagePicker,
    material: MaterialChooser,
    new: New,
    publish: Publish,
    save: Save,
    share: Share,
    sign_in: SignIn,
};
