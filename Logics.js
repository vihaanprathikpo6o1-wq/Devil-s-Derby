import * as THREE from './libs/three.module.js';
import { GLTFLoader } from './libs/GLTFLoader.js';
import * as CANNON from './libs/cannon-es.js';

// --- Scene Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x222222);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, -10);
camera.lookAt(0,0,0);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// --- Cannon World ---
const world = new CANNON.World({
    gravity: new CANNON.Vec3(0, -9.82, 0)
});

// --- Ground ---
const groundBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
});
groundBody.quaternion.setFromEuler(-Math.PI/2, 0, 0);
world.addBody(groundBody);

const groundGeo = new THREE.PlaneGeometry(200, 200);
const groundMat = new THREE.MeshStandardMaterial({color:0x555555});
const groundMesh = new THREE.Mesh(groundGeo, groundMat);
groundMesh.rotation.x = -Math.PI/2;
scene.add(groundMesh);

// --- Lighting ---
const ambient = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambient);
const directional = new THREE.DirectionalLight(0xffffff, 0.8);
directional.position.set(10, 20, 10);
scene.add(directional);

// --- Load Cars ---
const loader = new GLTFLoader();
const cars = [];

const carFiles = ['./models/player.glb', './models/ai1.glb', './models/ai2.glb', './models/ai3.glb'];

carFiles.forEach((file, i) => {
    loader.load(file, gltf => {
        const carMesh = gltf.scene;
        carMesh.scale.set(1,1,1);
        carMesh.position.set(i*5, 0, 0);
        scene.add(carMesh);

        // Physics body
        const chassisShape = new CANNON.Box(new CANNON.Vec3(2, 0.5, 4));
        const chassisBody = new CANNON.Body({ mass: 1500 });
        chassisBody.addShape(chassisShape);
        chassisBody.position.set(i*5, 1, 0);
        world.addBody(chassisBody);

        cars.push({mesh: carMesh, body: chassisBody});
    });
});

// --- Controls ---
const keys = {};
window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

// --- Animate ---
const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    world.step(1/60, delta);

    // Basic player control (first car)
    if(cars[0]) {
        const car = cars[0];
        if(keys['w']) car.body.position.z -= 0.2;
        if(keys['s']) car.body.position.z += 0.2;
        if(keys['a']) car.body.position.x -= 0.2;
        if(keys['d']) car.body.position.x += 0.2;

        // Sync mesh with physics
        car.mesh.position.copy(car.body.position);
        car.mesh.quaternion.copy(car.body.quaternion);

        // Camera follow
        camera.position.x = car.mesh.position.x;
        camera.position.z = car.mesh.position.z - 10;
        camera.position.y = car.mesh.position.y + 5;
        camera.lookAt(car.mesh.position);
    }

    // Sync AI cars
    for(let i=1;i<cars.length;i++){
        const car = cars[i];
        // Simple AI: move forward
        car.body.position.z -= 0.1;
        car.mesh.position.copy(car.body.position);
        car.mesh.quaternion.copy(car.body.quaternion);
    }

    renderer.render(scene, camera);
}
animate();
