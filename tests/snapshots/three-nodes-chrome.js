const material = new THREE.MeshStandardNodeMaterial();
const vec4_Base = vec4(0.85430, 0.87942, 0.91356, 1.00000).toVar();
const float_Metal = float(1.000).toVar();
const float_Roughness = float(0.030).toVar();
material.colorNode = vec4_Base.xyz;
material.metalnessNode = float_Metal;
material.roughnessNode = float_Roughness;