import { THREE } from '../kit/exhibit-kit.js';
import { ceilingFcu, pipe, mat, SUP, RET, valveBody, actuator } from '../kit/equipment.js';

// 47 的复制客房各自拥有风机、水阀和支路；不借用楼体里隐藏风盘的状态。
export function roomFanCoil(X, parent, at, index) {
  const fcu = ceilingFcu(parent, at);
  fcu.g.name = 'a6-room-fan-coil';
  const rotors = [-.22, .22].map((x, number) => {
    const vent = new THREE.Mesh(new THREE.CircleGeometry(.105, 24), mat('#34434a'));
    vent.position.set(x, .14, .302);
    fcu.g.add(vent);
    const rotor = new THREE.Group();
    rotor.name = number ? 'a6-room-fan-2' : 'a6-room-fan';
    rotor.position.set(x, .14, .305);
    fcu.g.add(rotor);
    for (let blade = 0; blade < 3; blade++) {
      const part = new THREE.Mesh(new THREE.BoxGeometry(.08, .028, .005), mat('#a9bec6'));
      part.geometry.translate(.043, 0, 0);
      part.rotation.z = blade * Math.PI * 2 / 3;
      rotor.add(part);
    }
    return rotor;
  });
  const circuit = `a6-room-${index + 1}`;
  const [x, y, z] = fcu.supPort;
  pipe(parent, [[x + .5, y - .45, z], [x + .5, y, z], fcu.supPort], .028, SUP, { circuit });
  pipe(parent, [fcu.retPort, [x + .38, y, fcu.retPort[2]], [x + .38, y - .45, fcu.retPort[2]]], .028, RET, { circuit });
  const valve = actuator(parent, valveBody(parent, [x + .2, y, z], { r: .04, along: 'x' }));
  valve.g.rotation.y = Math.PI / 2; // 开阀指针沿 x 向供水管，关闭时再相对横转 90°。
  valve.pointer.name = 'a6-room-water-valve';
  let running = false;
  X.flowing(circuit, () => running);

  const air = new THREE.Group();
  air.name = 'a6-room-air';
  air.position.set(...fcu.outlet);
  parent.add(air);
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform float uTime; uniform float uOn; varying vec2 vUv;
      void main(){float u=vUv.x;float head=fract(u*1.6-uTime*.55);
      float streak=smoothstep(0.0,.55,head)*(1.0-smoothstep(.55,.62,head));
      float ends=smoothstep(0.0,.04,u)*pow(1.0-u,1.6);
      gl_FragColor=vec4(.3,.65,.93,uOn*ends*(.18+.8*streak));}`,
  });
  for (let line = 0; line < 5; line++) {
    const offset = (line - 2) * .18;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(offset, 0, 0), new THREE.Vector3(offset, -.4, .06),
      new THREE.Vector3(offset * 1.15, -.8, .4), new THREE.Vector3(offset * 1.3, -1.1, 1.05),
    ]);
    air.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .012, 5, false), material));
  }
  // 阀位在机身旁可见；关闭时指针横转 90°，支路水流由同一个 running 控制。
  return {
    g: fcu.g,
    tick(dt, on, speed = 1) {
      running = on;
      for (const rotor of rotors) if (running) rotor.rotation.z += dt * 9 * speed;
      fcu.led.material.emissiveIntensity = running ? 2 : 0;
      valve.pointer.rotation.y = running ? 0 : Math.PI / 2;
      material.uniforms.uOn.value = running ? 1 : 0;
      material.uniforms.uTime.value += dt * speed;
    },
  };
}
