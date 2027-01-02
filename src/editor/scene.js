/**
 * What the preview has around the material: its meshes and its settings. This is the only list of them: the panels, the tools of
 * the agents and what is saved with the graph are made from it. A new setting goes here, and in the renderers that use it.
 *
 *   name          as it is saved
 *   group         folder of the panel Properties. Without it only the files have it
 *   value         for the graphs that do not say it
 *   is_flag       if it is in view.flags, that are saved as node_flags. The others are in the scene_properties
 *   min, max, choices, color   see properties.js
 *   needs_lighting   only for the renderers that have has_lighting
 *   agent         what it is, for the agents. The ones without it have their own code in src/agent/scene.js
 */
export const settings = [
    { name: 'color', group: 'Lighting', value: '#ffffff', color: true },
    { name: 'light_dir_x', group: 'Lighting', value: 1, min: -1, max: 1 },
    { name: 'light_dir_y', group: 'Lighting', value: 1, min: -1, max: 1 },
    { name: 'light_dir_z', group: 'Lighting', value: 1, min: -1, max: 1 },

    { name: 'blending', group: 'Material', is_flag: true, value: false, agent: 'true to see the alpha' },
    { name: 'blending_mode', group: 'Material', is_flag: true, value: 'additive', choices: ['additive', 'substractive', 'multiplicative', 'alpha_blended', 'screen'],
        agent: 'how it is mixed with what is behind, if blending is true' },
    { name: 'flip_normals', group: 'Material', is_flag: true, value: false, agent: 'to see the mesh from the inside' },
    { name: 'two_sided', group: 'Material', is_flag: true, value: false, agent: 'to also see the back of the faces' },
    { name: 'depth_test', is_flag: true, value: true },
    { name: 'depth_write', is_flag: true, value: true },
    { name: 'alpha_threshold', group: 'Material', value: 0.5, min: 0, max: 1, agent: 'for the alpha clip of Output' },

    { name: 'environment_name', group: 'Environment', value: 'default' },
    { name: 'environment_intensity', group: 'Environment', value: 1, min: 0, max: 3, needs_lighting: true,
        agent: 'how strong the light and the reflections of the environment are, 1 is the normal. Only for node materials, like the next two' },
    { name: 'environment_rotation', group: 'Environment', value: 0, min: 0, max: 360, needs_lighting: true, agent: 'degrees around the vertical axis, to move the reflections' },
    { name: 'tone_mapping', group: 'Environment', value: 'None', choices: ['None', 'AgX', 'Neutral', 'ACES Filmic'], needs_lighting: true,
        agent: 'None shows the exact colors, and what is brighter than white is cut. The others keep the detail of strong lights: Neutral changes the colors the least, and AgX is softer' },
];

const getValues = (list) => Object.fromEntries(list.map(({ name, value }) => [name, value]));

export const default_flags = getValues(settings.filter(({ is_flag }) => is_flag));
export const default_scene_properties = getValues(settings.filter(({ is_flag }) => !is_flag));
// These never come from the graph that was open before
export const default_environment_properties = getValues(settings.filter(({ needs_lighting }) => needs_lighting));

// Each renderer has to have all of them. `is_flat` is for the ones on the floor, that are only seen from above
export const meshes = [
    { id: 'sphere', icon: 'fa-globe', label: 'Sphere' },
    { id: 'shaderball', icon: 'fa-dot-circle-o', label: 'Shader ball' },
    { id: 'box', icon: 'fa-cube', label: 'Cube' },
    { id: 'plane', icon: 'fa-square-o', label: 'Plane' },
    { id: 'cloth', icon: 'fa-flag-o', label: 'Cloth, over a sphere' },
    { id: 'floor', icon: 'fa-minus', label: 'Floor', is_flat: true },
    { id: 'pool', icon: 'fa-tint', label: 'Pool, to see through water', is_flat: true },
    { id: 'torus', icon: 'fa-circle-o', label: 'Torus' },
    { id: 'lee', icon: 'fa-user', label: 'Lee' },
    { id: 'suzanne', icon: 'fa-smile-o', label: 'Suzanne' },
    { id: 'grass', icon: 'fa-leaf', label: 'Blade of grass' },
    { id: 'gem', icon: 'fa-diamond', label: 'Cut stone' },
];
export const default_mesh = 'lee';
export const model_mesh = 'drop_mesh'; // the one of the person, see model.js

// How the environment is seen, for the renderers. The properties can come from the file of someone else
export function getEnvironment({ environment_intensity, environment_rotation, tone_mapping }) {
    const { choices } = settings.find(({ name }) => name === 'tone_mapping');
    return {
        intensity: Number.isFinite(environment_intensity) ? Math.max(0, environment_intensity) : 1,
        rotation: Number.isFinite(environment_rotation) ? environment_rotation * Math.PI / 180 : 0, // in radians
        tone_mapping: choices.includes(tone_mapping) ? tone_mapping : 'None',
    };
}
