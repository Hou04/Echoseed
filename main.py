#!/usr/bin/env python3
"""
ECHOSEED - Exo-Scientific Cognitive Ecosystem Emulator & Evolutionary Digital Earth

Main entry point for the Python simulation backend.
This can be run standalone or integrated with the TypeScript frontend via API.

Usage:
    python main.py                    # Run with defaults
    python main.py --ticks 10000      # Run for 10000 ticks
    python main.py --api              # Start FastAPI server
    python main.py --export data.json # Export simulation data
"""

import argparse
import json
import time
import sys
from pathlib import Path

# Add engine to path
sys.path.insert(0, str(Path(__file__).parent))

from engine.core import World, WorldConfig, create_ecosystem
from engine.biology import Genome, PopulationTracker


def run_simulation(
    ticks: int = 1000,
    population: int = 100,
    verbose: bool = True
) -> dict:
    """
    Run a complete simulation.
    
    Args:
        ticks: Number of simulation ticks to run
        population: Initial population size
        verbose: Print progress updates
    
    Returns:
        Final simulation statistics
    """
    # Create world
    config = WorldConfig(
        initial_agents=population,
        initial_resources=population // 2,
        mutation_rate=0.1,
        genetic_drift=0.05
    )
    
    world = World(config)
    world.initialize()
    
    if verbose:
        print(f"ECHOSEED Simulation Started")
        print(f"  Initial Agents: {len(world.agents)}")
        print(f"  World Size: {config.width}x{config.height}")
        print(f"  Target Ticks: {ticks}")
        print("-" * 40)
    
    start_time = time.time()
    
    # Run simulation
    for tick in range(ticks):
        stats = world.step()
        
        if verbose and tick % 100 == 0:
            print(f"Tick {tick:5d} | Agents: {stats['agent_count']:3d} | "
                  f"Species: {stats['species_count']:2d} | "
                  f"Biodiversity: {stats['biodiversity']:.3f}")
        
        # End early if population extinct
        if stats['agent_count'] == 0:
            if verbose:
                print("Population extinct!")
            break
    
    elapsed = time.time() - start_time
    final_stats = world.get_stats()
    
    if verbose:
        print("-" * 40)
        print(f"Simulation Complete in {elapsed:.2f}s")
        print(f"  Final Population: {final_stats['agent_count']}")
        print(f"  Final Species: {final_stats['species_count']}")
        print(f"  Biodiversity Index: {final_stats['biodiversity']:.4f}")
        print(f"  Ticks per second: {ticks / elapsed:.1f}")
    
    return final_stats


def export_data(
    filename: str,
    ticks: int = 1000,
    population: int = 50
) -> None:
    """Run simulation and export data to JSON file."""
    config = WorldConfig(initial_agents=population)
    world = World(config)
    world.initialize()
    
    history = []
    
    for tick in range(ticks):
        world.step()
        if tick % 10 == 0:  # Sample every 10 ticks
            history.append(world.export_state())
    
    data = {
        'metadata': {
            'ticks': ticks,
            'initial_population': population,
            'timestamp': time.strftime('%Y-%m-%d %H:%M:%S')
        },
        'final_state': world.export_state(),
        'history_samples': history
    }
    
    with open(filename, 'w') as f:
        json.dump(data, f, indent=2)
    
    print(f"Exported simulation data to {filename}")


def start_api_server(host: str = "0.0.0.0", port: int = 8000) -> None:
    """Start FastAPI server for web integration."""
    try:
        import uvicorn
        from api.simulation_routes import app
        
        print(f"Starting ECHOSEED API server on {host}:{port}")
        uvicorn.run(app, host=host, port=port)
    except ImportError:
        print("FastAPI/Uvicorn not installed. Install with:")
        print("  pip install fastapi uvicorn")
        sys.exit(1)


def main():
    """Main entry point."""
    parser = argparse.ArgumentParser(
        description="ECHOSEED - Digital Earth Ecosystem Simulator"
    )
    
    parser.add_argument(
        '--ticks', '-t',
        type=int,
        default=1000,
        help='Number of simulation ticks (default: 1000)'
    )
    
    parser.add_argument(
        '--population', '-p',
        type=int,
        default=50,
        help='Initial population size (default: 50)'
    )
    
    parser.add_argument(
        '--export', '-e',
        type=str,
        metavar='FILE',
        help='Export simulation data to JSON file'
    )
    
    parser.add_argument(
        '--api',
        action='store_true',
        help='Start FastAPI server for web integration'
    )
    
    parser.add_argument(
        '--host',
        type=str,
        default='0.0.0.0',
        help='API server host (default: 0.0.0.0)'
    )
    
    parser.add_argument(
        '--port',
        type=int,
        default=8000,
        help='API server port (default: 8000)'
    )
    
    parser.add_argument(
        '--quiet', '-q',
        action='store_true',
        help='Suppress output'
    )
    
    args = parser.parse_args()
    
    if args.api:
        start_api_server(args.host, args.port)
    elif args.export:
        export_data(args.export, args.ticks, args.population)
    else:
        run_simulation(
            ticks=args.ticks,
            population=args.population,
            verbose=not args.quiet
        )


if __name__ == '__main__':
    main()