
import { Experiment, Annotation, WorldConfig, CitationFormat } from '../../types';
import { DEFAULT_WORLD_CONFIG } from '../../constants';

export class LabService {
  private experiments: Map<string, Experiment> = new Map();
  private annotations: Annotation[] = [];
  private currentExperimentId: string | null = null;

  constructor() {
    // Initialize with a root experiment
    const rootId = 'EXP-0000-GENESIS';
    this.experiments.set(rootId, {
      id: rootId,
      parentId: null,
      name: 'Genesis Baseline',
      author: 'System',
      timestamp: Date.now(),
      config: DEFAULT_WORLD_CONFIG,
      tags: ['baseline', 'stable'],
      doi: '10.ECHO/0000.GENESIS',
      notes: 'Initial stable configuration.'
    });
    this.currentExperimentId = rootId;
  }

  // --- REPOSITORY MANAGEMENT ---

  public createExperiment(
    name: string, 
    author: string, 
    config: WorldConfig, 
    tags: string[], 
    notes: string,
    parentId: string | null
  ): Experiment {
    const timestamp = Date.now();
    // Generate a pseudo-DOI based on hash of config + time
    const hash = Math.abs(JSON.stringify(config).split('').reduce((a,b)=>{a=((a<<5)-a)+b.charCodeAt(0);return a&a},0));
    const shortHash = hash.toString(16).toUpperCase().substring(0, 4);
    const id = `EXP-${new Date().getFullYear()}-${shortHash}-${Math.floor(Math.random()*1000)}`;
    const doi = `10.ECHO/${new Date().getFullYear()}.${shortHash}`;

    const experiment: Experiment = {
      id,
      parentId,
      name,
      author,
      timestamp,
      config: { ...config }, // Deep copy config
      tags,
      doi,
      notes
    };

    this.experiments.set(id, experiment);
    this.currentExperimentId = id;
    return experiment;
  }

  public forkExperiment(originalId: string, newConfig: WorldConfig, author: string, reason: string): Experiment {
    const parent = this.experiments.get(originalId);
    if (!parent) throw new Error("Parent experiment not found");

    return this.createExperiment(
      `Fork of ${parent.name}`,
      author,
      newConfig,
      [...parent.tags, 'fork'],
      `Forked from ${originalId}. Reason: ${reason}`,
      originalId
    );
  }

  public getExperiment(id: string): Experiment | undefined {
    return this.experiments.get(id);
  }

  public getAllExperiments(): Experiment[] {
    return Array.from(this.experiments.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  public getCurrentExperiment(): Experiment | undefined {
    return this.currentExperimentId ? this.experiments.get(this.currentExperimentId) : undefined;
  }

  public setCurrentExperiment(id: string) {
    if (this.experiments.has(id)) {
      this.currentExperimentId = id;
    }
  }

  // --- LINEAGE ---

  public getLineage(experimentId: string): Experiment[] {
    const lineage: Experiment[] = [];
    let current = this.experiments.get(experimentId);
    while (current) {
      lineage.unshift(current);
      current = current.parentId ? this.experiments.get(current.parentId) : undefined;
    }
    return lineage;
  }

  // --- ANNOTATIONS ---

  public addAnnotation(tick: number, content: string, author: string, targetId?: string): Annotation {
    if (!this.currentExperimentId) throw new Error("No active experiment");

    const annotation: Annotation = {
      id: `NOTE-${Date.now()}`,
      experimentId: this.currentExperimentId,
      tick,
      targetId,
      content,
      author,
      timestamp: Date.now()
    };
    this.annotations.push(annotation);
    return annotation;
  }

  public getAnnotations(experimentId: string): Annotation[] {
    return this.annotations.filter(a => a.experimentId === experimentId).sort((a, b) => a.tick - b.tick);
  }

  // --- CITATION GENERATOR ---

  public generateCitation(experimentId: string): CitationFormat | null {
    const exp = this.experiments.get(experimentId);
    if (!exp) return null;

    const year = new Date(exp.timestamp).getFullYear();
    
    // APA Style
    const apa = `${exp.author}. (${year}). ${exp.name} [Simulation]. ECHOSEED Engine. DOI: ${exp.doi}`;

    // BibTeX
    const bibtex = `@software{echoseed_${exp.id.replace(/-/g, '_')},
  author = {${exp.author}},
  title = {${exp.name}},
  year = {${year}},
  note = {${exp.notes}},
  doi = {${exp.doi}},
  publisher = {ECHOSEED Engine}
}`;

    return { apa, bibtex };
  }
}
