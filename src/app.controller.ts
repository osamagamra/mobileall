import {
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Res,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import * as fs from 'fs';
import { AppService } from './app.service';
import { multerConfig, multerOptions, multerOptionsExactName } from './utils';
import { LoggingInterceptor } from './logging.interceptor';

// @UseInterceptors(LoggingInterceptor)
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('api/upload/:filename')
  seeUploadedFile(@Param('filename') image, @Res() res) {
    try {
      return res.sendFile(image, { root: multerConfig.dest });
    } catch (err) {
      throw new HttpException(err, HttpStatus.NOT_FOUND);
    }
  }
  @Delete('api/upload/:filename')
  DeleteUploadedFile(@Param('filename') filename) {
    try {
      const filePath = multerConfig.dest + '/' + filename;
      fs.unlinkSync(filePath);

      return 'file deleted';
    } catch (err) {
      throw new HttpException(err, HttpStatus.NOT_FOUND);
    }
  }

  @Post('api/upload')
  @UseInterceptors(FileInterceptor('file', multerOptions))
  uploadFile(
    @UploadedFile()
    file: Express.Multer.File,
  ) {
    const response = {
      originalname: file?.originalname,
      filename: file?.filename,
    };
    return response;
  }
  @Post('api/upload/ExactName')
  @UseInterceptors(FileInterceptor('file', multerOptionsExactName))
  uploadFileExactName(
    @UploadedFile()
    file: Express.Multer.File,
  ) {
    const response = {
      originalname: file?.originalname,
      filename: file?.filename,
    };
    return response;
  }

  @Post('api/upload/multiple')
  @UseInterceptors(FilesInterceptor('files', 20, multerOptions))
  async uploadMultipleFiles(@UploadedFiles() files) {
    const response = [];

    files.forEach((file) => {
      const fileReponse = {
        originalname: file?.originalname,
        filename: file.filename,
      };
      response.push(fileReponse);
    });
    return response;
  }
}
