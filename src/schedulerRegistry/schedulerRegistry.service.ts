import { Injectable, Logger } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import moment from 'moment';
import { BCService } from 'src/configuration/BC/BC.service';

export class SchedulerRegistryService {
  private readonly logger = new Logger('CooptaliteApp');
  private readonly schedulerRegistry = new SchedulerRegistry();

  async addCronJobService(name: string, seconds: string, funTorun: void) {
    const job = new CronJob(`${seconds}`, () => {
      funTorun;
      const BC = JSON.parse(name);
      this.schedulerRegistry.deleteCronJob(name);
      this.logger.warn(`job ${name} TERMINATED !`);
    });

    this.schedulerRegistry.addCronJob(name, job);
    job.start();

    this.logger.warn(
      `job ${name} added for each minute at ${seconds} seconds!`,
    );
    return `job ${name} added for each minute at ${seconds} seconds!`;
  }

  async deleteCronService(name: string) {
    this.schedulerRegistry.deleteCronJob(name);
    this.logger.warn(`job ${name} deleted!`);
  }

  getCronsService() {
    const jobs = this.schedulerRegistry.getCronJobs();
    jobs.forEach((value, key, map) => {
      let next;
      try {
        //next = value.nextDates().toDate();
      } catch (e) {
        next = 'error: next fire date is in the past!';
      }
      this.logger.log(`job: ${key} -> next: ${next}`);
    });

    return jobs;
  }

  async addTimeout(name: string, milliseconds: number, funTorun: void) {
    const callback = () => {
      this.logger.warn(`${name} Ex BC ....`);
      funTorun;
      this.deleteTimeout(name);
    };

    const timeout = setTimeout(callback, milliseconds);
    this.schedulerRegistry.addTimeout(name, timeout);
  }

  async deleteTimeout(name: string) {
    this.schedulerRegistry.deleteTimeout(name);
    this.logger.warn(`Timeout ${name} deleted!`);
  }

  async getTimeouts() {
    const timeouts = this.schedulerRegistry.getTimeouts();
    timeouts.forEach((key) => this.logger.log(`Timeout: ${key}`));
  }

  async HasTimeout(name: string) {
    const timeouts = this.schedulerRegistry.getTimeouts();
    const hasTimeout = timeouts.find((key) => key === name);
    return hasTimeout;
  }
}
