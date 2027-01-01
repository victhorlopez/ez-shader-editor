// How the environment and the colors of the preview are seen. They are saved with the graph, and only the node materials use them.

export const tone_mappings = ['None', 'AgX', 'Neutral', 'ACES Filmic'];

export const default_environment_properties = {
    environment_intensity: 1,
    environment_rotation: 0, // degrees around the vertical axis
    tone_mapping: 'None',
};

// The properties can come from the file of someone else
export function getEnvironment({ environment_intensity, environment_rotation, tone_mapping }) {
    return {
        intensity: Number.isFinite(environment_intensity) ? Math.max(0, environment_intensity) : 1,
        rotation: Number.isFinite(environment_rotation) ? environment_rotation * Math.PI / 180 : 0, // in radians
        tone_mapping: tone_mappings.includes(tone_mapping) ? tone_mapping : 'None',
    };
}
