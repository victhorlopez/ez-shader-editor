// The names of the properties as they are read. In the files, the code and the tools of the agents they stay as they are
const names = {
    is_global: 'Global', global_name: 'Global name', light_dir_x: 'Direction X', light_dir_y: 'Direction Y', light_dir_z: 'Direction Z',
    environment_intensity: 'Intensity', environment_rotation: 'Rotation', two_sided: 'Two sided',
};

export function getLabel(name) {
    if (Object.hasOwn(names, name)) return names[name];
    const text = name.replaceAll('_', ' ').trim();
    return text && text[0].toUpperCase() + text.slice(1);
}
