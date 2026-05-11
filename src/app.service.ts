import { Injectable, OnModuleInit } from '@nestjs/common';
import { ProducerService } from './kafka/producer.service';
import { InjectModel } from '@nestjs/mongoose';
import { actualiteDocument } from './actualite/actualite.schema';
import { Model } from 'mongoose';

@Injectable()
export class AppService {
  // constructor(private readonly producerService: ProducerService ){}
  // async getHello() {
  //   await this.producerService.produce({
  //     topic: 'test3',
  //     messages: [
  //       {
  //         value: 'Hello Word',
  //       },
  //     ],
  //   });
  //   return 'Hello World!';
  // }
}
