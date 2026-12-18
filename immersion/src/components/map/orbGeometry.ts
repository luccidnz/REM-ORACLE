import {BufferGeometry,Float32BufferAttribute} from 'three';
import {astralMesh,smoothAstralSeams,ASTRAL_FORM_REVISION} from '@/core/map/astralGeometry';
import type {OrbAppearance} from '@/core/map/orbAppearance';
import type {EffectiveMapQuality} from '@/core/map/renderPolicy';
export function createOrbGeometry(appearance:OrbAppearance,quality:EffectiveMapQuality){
 const m=astralMesh(appearance,quality),g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(m.positions,3));g.setAttribute('uv',new Float32BufferAttribute(m.uvs,2));g.setAttribute('sheet',new Float32BufferAttribute(m.sheets,1));g.setIndex(m.indices);g.computeVertexNormals();const normal=g.getAttribute('normal');smoothAstralSeams(normal.array as Float32Array,m.seams);normal.needsUpdate=true;g.computeBoundingSphere();g.userData.astralFormRevision=ASTRAL_FORM_REVISION;return g;
}

