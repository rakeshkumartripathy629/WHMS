import { Logger } from '@config/logger';

interface ScheduledJob {
  name: string;
  intervalMs: number;
  run: () => Promise<unknown> | void;
  running: boolean;
  enabled: boolean;
  timer: NodeJS.Timeout | null;
}

class SchedulerService {
  private jobs = new Map<string, ScheduledJob>();
  private started = false;

  register(name: string, intervalMs: number, run: () => Promise<unknown> | void): void {
    this.jobs.set(name, {
      name,
      intervalMs,
      run,
      running: false,
      enabled: true,
      timer: null
    });
    Logger.info(`Scheduler job registered: ${name} (every ${intervalMs}ms)`);
  }

  start(): void {
    if (this.started) return;

    for (const job of this.jobs.values()) {
      const tick = async (): Promise<void> => {
        if (job.running || !job.enabled) return;
        job.running = true;
        try {
          await job.run();
        } catch (error) {
          Logger.error(`Scheduler job "${job.name}" failed`, error);
        } finally {
          job.running = false;
        }
      };

      void tick();
      job.timer = setInterval(tick, job.intervalMs);
      if (job.timer.unref) job.timer.unref();
    }

    this.started = true;
    Logger.info('Scheduler started');
  }

  stop(): void {
    for (const job of this.jobs.values()) {
      if (job.timer) {
        clearInterval(job.timer);
        job.timer = null;
      }
    }
    this.started = false;
    Logger.info('Scheduler stopped');
  }

  isRunning(): boolean {
    return this.started;
  }
}

export const scheduler = new SchedulerService();
