// The scene as the agents see it. Most of it comes from the list of settings of the editor, and here is what they see in another way.
import { meshes, settings } from '../editor/scene.js';
import { describe } from '../editor/properties.js';
import { ToolError } from './names.js';
import { readColor, readValue, withoutExtension } from './write.js';

export const mesh_names = meshes.map(({ id }) => id);

const LIGHT = ['light_dir_x', 'light_dir_y', 'light_dir_z'];
const listed = settings.filter(({ agent }) => agent);
const getObject = (editor, { is_flag }) => (is_flag ? editor.preview.view.flags : editor.document.scene_properties);

// The schema of a setting, as tools.js needs it
function getSchema({ value, choices, min, max, agent }) {
    return { type: typeof value, ...(choices && { enum: choices }), ...(min !== undefined && { minimum: min, maximum: max }), description: agent };
}

export const scene_input = {
    material: { type: 'string', enum: ['standard', 'physical', 'subsurface', 'phong', 'lambert', 'toon', 'basic'], description: 'standard is the normal one, physical also has clearcoat, transmission, sheen, iridescence and anisotropy, and subsurface is physical with light that goes through it' },
    mesh: { type: 'string', enum: mesh_names, description: 'sphere is good for most materials, shaderball to see them in curves and edges, plane and box to see a pattern, pool for water' },
    light_color: { type: 'string', description: 'like "#ffffff"' },
    light_direction: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3, description: 'from the object to the light, each number from -1 to 1' },
    environment: { type: 'string', description: 'one of the environments of list_assets, it is what the material reflects. studio, sunset and overcast have a stronger and more real light, and studio is the best one for metals and glass' },
    ...Object.fromEntries(listed.map((setting) => [setting.name, getSchema(setting)])),
    show_grid: { type: 'boolean' },
    show_skybox: { type: 'boolean' },
};

export function getScene(editor) {
    const { preview: { view }, document: { scene_properties: scene } } = editor;
    return {
        mesh: view.mesh,
        material: editor.compiler.material_types ? editor.graphs.material.material : 'raw shader',
        light_color: scene.color,
        light_direction: LIGHT.map((name) => scene[name]),
        environment: editor.textures.environment,
        ...Object.fromEntries(listed.filter(({ needs_lighting }) => !needs_lighting || editor.preview.has_lighting).map((setting) => [setting.name, getObject(editor, setting)[setting.name]])),
        show_grid: view.show_grid,
        show_skybox: view.show_skybox,
    };
}

// The changes that an agent asks for, inside of Editor.edit
export function applyScene(editor, { mesh, material, light_color, light_direction, environment, show_grid, show_skybox, ...values }) {
    const { document: { scene_properties }, preview: { view } } = editor;
    const choose = (value, choices, name) => readValue({ type: 'choice', choices }, value, name);
    if (material !== undefined) {
        if (!editor.compiler.material_types) throw new ToolError('Only node materials have a kind, and the editor is showing a raw shader. The person can change it in "Kind", in the window of Export');
        editor.graphs.material.material = choose(material, editor.compiler.material_types.map(({ id }) => id), 'material');
    }
    if (light_color !== undefined) scene_properties.color = readColor(light_color, 'light_color');
    if (light_direction !== undefined) {
        const is_valid = Array.isArray(light_direction) && light_direction.length === 3 && light_direction.every((value) => Number.isFinite(value) && Math.abs(value) <= 1) && light_direction.some(Boolean);
        if (!is_valid) throw new ToolError('light_direction has to be three numbers from -1 to 1, like [1, 1, 1]. It goes from the object to the light');
        LIGHT.forEach((name, i) => { scene_properties[name] = light_direction[i]; });
    }
    for (const [name, value] of Object.entries(values)) {
        if (value === undefined) continue;
        const setting = listed.find((setting) => setting.name === name);
        if (!setting) throw new ToolError(`set_scene has nothing called "${name}"`);
        if (setting.needs_lighting && !editor.preview.has_lighting) throw new ToolError(`${name} is only for node materials, and the editor is showing a raw shader. The person can change it in "Kind", in the window of Export`);
        const object = getObject(editor, setting);
        object[name] = readValue(describe(object, name, setting), value, name);
    }
    if (environment !== undefined) {
        const file = (editor.images.cubemap || []).find((file) => withoutExtension(file) === environment);
        if (!file) throw new ToolError(`environment has to be one of ${(editor.images.cubemap || []).map(withoutExtension).join(', ')}`);
        editor.setEnvironment(file);
    }
    if (mesh !== undefined) editor.preview.setMesh(choose(mesh, mesh_names, 'mesh'));
    if (show_grid !== undefined && readValue({ type: 'boolean' }, show_grid, 'show_grid') !== view.show_grid) editor.preview.toggle('show_grid');
    if (show_skybox !== undefined && readValue({ type: 'boolean' }, show_skybox, 'show_skybox') !== view.show_skybox) editor.preview.toggle('show_skybox');
    editor.inspector.reloadSettings();
}
