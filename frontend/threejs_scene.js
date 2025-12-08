
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

/**
 * ECHOSEED 3D Visualization Engine
 * Handles rendering of the simulation state using WebGL/Three.js
 */
export class SceneManager {
  constructor(containerElement) {
    this.container = containerElement;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    
    // Meshes
    this.agentMesh = null;
    this.resourceMesh = null;
    this.obstacleMesh = null;
    this.gridHelper = null;
    
    // Interaction
    this.raycaster = new THREE.Raycaster();
    this.interactionPlane = null; // Invisible plane for raycasting
    
    // Constants mapping 2D physics world to 3D scene
    // Physics World: 0..800 (W), 0..600 (H)
    // 3D Scene: -400..400 (X), -300..300 (Z)
    this.offsetX = -400;
    this.offsetZ = -300; 

    this.init();
  }

  init() {
    // 1. Scene Setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050505);
    this.scene.fog = new THREE.FogExp2(0x050505, 0.002);

    // 2. Camera
    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 2000);
    this.camera.position.set(0, 500, 400); // Higher angle for editor view
    this.camera.lookAt(0, 0, 0);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.container.appendChild(this.renderer.domElement);

    // 4. Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxDistance = 1000;
    // Limit vertical angle to prevent going under the floor
    this.controls.maxPolarAngle = Math.PI / 2;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0x404040, 2); 
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2);
    dirLight.position.set(100, 200, 100);
    dirLight.castShadow = true;
    this.scene.add(dirLight);

    // 6. World Grid & Interaction Plane
    const gridSize = 1000;
    this.gridHelper = new THREE.GridHelper(gridSize, 50, 0x333333, 0x111111);
    this.scene.add(this.gridHelper);

    // Invisible plane for clicking
    const planeGeometry = new THREE.PlaneGeometry(gridSize, gridSize);
    const planeMaterial = new THREE.MeshBasicMaterial({ visible: false });
    this.interactionPlane = new THREE.Mesh(planeGeometry, planeMaterial);
    this.interactionPlane.rotation.x = -Math.PI / 2; // Lay flat
    this.scene.add(this.interactionPlane);

    // 7. Initialize Instanced Meshes
    this.initInstancedMeshes();

    // Resize Handler
    window.addEventListener('resize', this.onWindowResize.bind(this));
    
    // Start Render Loop
    this.animate();
  }

  initInstancedMeshes() {
    // Agents: Spheres
    const agentGeometry = new THREE.SphereGeometry(4, 16, 16);
    const agentMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xffffff, roughness: 0.3, metalness: 0.2
    });
    this.agentMesh = new THREE.InstancedMesh(agentGeometry, agentMaterial, 5000);
    this.agentMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.agentMesh.castShadow = true;
    this.scene.add(this.agentMesh);

    // Resources: Cubes
    const resGeometry = new THREE.BoxGeometry(6, 6, 6);
    const resMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x00b8ff, emissive: 0x00b8ff, emissiveIntensity: 0.5
    });
    this.resourceMesh = new THREE.InstancedMesh(resGeometry, resMaterial, 2000);
    this.resourceMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.resourceMesh);

    // Obstacles: Hexagonal Prisms (Cylinders with 6 segments)
    const obsGeometry = new THREE.CylinderGeometry(15, 15, 30, 6);
    const obsMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x444444, roughness: 0.8, metalness: 0.5
    });
    this.obstacleMesh = new THREE.InstancedMesh(obsGeometry, obsMaterial, 1000);
    this.obstacleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.obstacleMesh.receiveShadow = true;
    this.obstacleMesh.castShadow = true;
    this.scene.add(this.obstacleMesh);
  }

  updateVisibility(layers) {
    if (this.agentMesh) this.agentMesh.visible = layers.bio;
    if (this.resourceMesh) this.resourceMesh.visible = layers.climate;
    if (this.obstacleMesh) this.obstacleMesh.visible = layers.physics;
    if (this.gridHelper) this.gridHelper.visible = layers.physics;
  }

  updateState(entities) {
    if (!this.agentMesh || !this.resourceMesh || !this.obstacleMesh) return;

    let agentIndex = 0;
    let resourceIndex = 0;
    let obstacleIndex = 0;
    
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    entities.forEach(entity => {
      // Map 2D physics to 3D world
      const x = entity.physics.position.x + this.offsetX;
      const z = entity.physics.position.y + this.offsetZ;
      let y = entity.physics.radius; 

      if (entity.type === 'OBSTACLE') {
          y = 15; // Tall wall
          dummy.position.set(x, y, z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          
          if (obstacleIndex < this.obstacleMesh.count) {
              this.obstacleMesh.setMatrixAt(obstacleIndex, dummy.matrix);
              obstacleIndex++;
          }
      } else {
          dummy.position.set(x, y, z);
          const scale = entity.physics.radius / 4;
          dummy.scale.set(scale, scale, scale);
          dummy.updateMatrix();

          if (entity.type === 'BIO_AGENT') {
            if (agentIndex < this.agentMesh.count) {
              this.agentMesh.setMatrixAt(agentIndex, dummy.matrix);
              
              if (entity.overrideAction) {
                  // Active Override: Bright White Pulse
                  color.setHex(0xffffff);
              } else if (entity.genome && entity.genome.color) {
                  color.set(entity.genome.color);
              } else {
                  color.setHex(0x00ff9d);
              }
              
              this.agentMesh.setColorAt(agentIndex, color);
              agentIndex++;
            }
          } else if (entity.type === 'RESOURCE') {
            if (resourceIndex < this.resourceMesh.count) {
              this.resourceMesh.setMatrixAt(resourceIndex, dummy.matrix);
              resourceIndex++;
            }
          }
      }
    });

    this.agentMesh.count = agentIndex;
    this.agentMesh.instanceMatrix.needsUpdate = true;
    if (this.agentMesh.instanceColor) this.agentMesh.instanceColor.needsUpdate = true;

    this.resourceMesh.count = resourceIndex;
    this.resourceMesh.instanceMatrix.needsUpdate = true;

    this.obstacleMesh.count = obstacleIndex;
    this.obstacleMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Raycasts against the ground plane to find where the user clicked.
   * @param {number} ndcX - Normalized Device Coordinates X (-1 to 1)
   * @param {number} ndcY - Normalized Device Coordinates Y (-1 to 1)
   * @returns {Object|null} { x: physicsX, y: physicsY } or null if no hit
   */
  getInteractionPoint(ndcX, ndcY) {
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    const intersects = this.raycaster.intersectObject(this.interactionPlane);

    if (intersects.length > 0) {
      const point = intersects[0].point;
      // Convert 3D world coords back to 2D physics coords
      // PhysicsX = WorldX - offsetX
      // PhysicsY = WorldZ - offsetZ
      return {
        x: point.x - this.offsetX,
        y: point.z - this.offsetZ
      };
    }
    return null;
  }

  onWindowResize() {
    if (!this.container || !this.camera || !this.renderer) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(this.animate.bind(this));
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
    this.controls.dispose();
  }
}
