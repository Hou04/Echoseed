"""
ECHOSEED Simulation API Routes
Main FastAPI application with simulation endpoints.
"""

try:
    from fastapi import FastAPI, HTTPException, BackgroundTasks
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel
except ImportError:
    # Stub for when FastAPI is not installed
    FastAPI = None
    BaseModel = object

from typing import List, Dict, Optional
import sys
from pathlib import Path

# Add parent to path for engine imports
sys.path.insert(0, str(Path(__file__).parent.parent))

if FastAPI:
    app = FastAPI(
        title="ECHOSEED API",
        description="Digital Earth Ecosystem Simulation API",
        version="1.0.0"
    )
    
    # CORS for frontend access
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app = None


# Request/Response Models
class WorldConfigRequest(BaseModel if BaseModel else object):
    width: float = 800
    height: float = 600
    initial_agents: int = 50
    initial_resources: int = 30
    mutation_rate: float = 0.1
    time_scale: float = 1.0


class SimulationStatus(BaseModel if BaseModel else object):
    tick: int
    agent_count: int
    species_count: int
    avg_energy: float
    biodiversity: float
    is_running: bool


class AgentData(BaseModel if BaseModel else object):
    id: str
    x: float
    y: float
    energy: float
    species_id: str
    age: int


# Global state
_world = None
_is_running = False


if app:
    @app.get("/")
    async def root():
        return {"message": "ECHOSEED API", "version": "1.0.0"}
    
    @app.post("/simulation/create")
    async def create_simulation(config: WorldConfigRequest):
        global _world
        from engine.core import World, WorldConfig
        
        world_config = WorldConfig(
            width=config.width,
            height=config.height,
            initial_agents=config.initial_agents,
            initial_resources=config.initial_resources,
            mutation_rate=config.mutation_rate,
            time_scale=config.time_scale
        )
        
        _world = World(world_config)
        _world.initialize()
        
        return {"status": "created", "tick": 0, "agents": len(_world.agents)}
    
    @app.post("/simulation/step")
    async def step_simulation(steps: int = 1):
        global _world
        if _world is None:
            raise HTTPException(status_code=400, detail="No simulation created")
        
        for _ in range(steps):
            _world.step()
        
        return _world.get_stats()
    
    @app.get("/simulation/status")
    async def get_status():
        global _world, _is_running
        if _world is None:
            return {"status": "no_simulation"}
        
        stats = _world.get_stats()
        return {
            **stats,
            "is_running": _is_running
        }
    
    @app.get("/simulation/agents")
    async def get_agents():
        global _world
        if _world is None:
            raise HTTPException(status_code=400, detail="No simulation")
        
        return [a.to_dict() for a in _world.agents if a.is_alive]
    
    @app.get("/simulation/export")
    async def export_simulation():
        global _world
        if _world is None:
            raise HTTPException(status_code=400, detail="No simulation")
        
        return _world.export_state()
    
    @app.post("/simulation/reset")
    async def reset_simulation():
        global _world
        if _world is not None:
            config = _world.config
            _world = None
            from engine.core import World
            _world = World(config)
            _world.initialize()
            return {"status": "reset", "agents": len(_world.agents)}
        return {"status": "no_simulation"}
