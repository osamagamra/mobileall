import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('uploadFile', () => {
    it('returns the uploaded file metadata', () => {
      expect(
        appController.uploadFile({
          originalname: 'cra.pdf',
          filename: 'stored-cra.pdf',
        } as Express.Multer.File),
      ).toEqual({
        originalname: 'cra.pdf',
        filename: 'stored-cra.pdf',
      });
    });
  });
});
