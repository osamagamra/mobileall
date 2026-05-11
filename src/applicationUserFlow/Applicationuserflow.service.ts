// import { Injectable } from '@nestjs/common';

// @Injectable()
// export class FlowService {}
import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import {
  ApplicationUserflow,
  ApplicationUserflowDocument,
} from 'src/applicationUserFlow/Applicationuserflow.schema';
import {
  CreateApplicationUserflowDTO,
  flow,
} from 'src/applicationUserFlow/dtos/Applicationuserflow.dto';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { FlowDocument } from 'src/flow/flow.schema';
import * as moment from 'moment';
import * as _ from 'lodash';
import { ApplicationDocument } from 'src/application/application.schema';
import { NotificationService } from 'src/notification/notification.service';
import { ApplicationFlowDocument } from 'src/applicationFlow/Applicationflow.schema';
@Injectable()
export class ApplicationUserflowService {
  constructor(
    @InjectModel('ApplicationUserflow')
    private readonly ApplicationUserflowModel: Model<ApplicationUserflowDocument>,
    @InjectModel('Flow')
    private readonly FlowModel: Model<FlowDocument>,
    @InjectModel('application')
    private readonly ApplicationModule: Model<ApplicationDocument>,
    @InjectModel('ApplicationFlow')
    private readonly ApplicationFlowModel: Model<ApplicationFlowDocument>,
    private readonly notificationService: NotificationService,
  ) {}

  async addApplicationUserflow(
    CreateApplicationUserflowDTO: CreateApplicationUserflowDTO,
  ): Promise<any> {
    const OldApplicationUserflow = await this.ApplicationUserflowModel.findOne({
      userId: CreateApplicationUserflowDTO.userId,
      ApplicationuserFlow: CreateApplicationUserflowDTO.ApplicationuserFlow,
    });

    if (!OldApplicationUserflow) {
      try {
        const newUser = await this.ApplicationUserflowModel.create(
          CreateApplicationUserflowDTO,
        );

        return newUser.save();
      } catch (err) {
        throw new HttpException(
          `Error: ${err.message}`,
          HttpStatus.BAD_REQUEST,
        );
      }
    } else {
      throw new HttpException(
        'ApplicationUserFlow already exist',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async addOrUpdateApplicationUserflowByOfferId(
    applicationId: string,
    companyId: string,
    userId: string,
  ): Promise<any> {
    const ExistApplicationUserFlow =
      await this.ApplicationUserflowModel.findOne({
        userId: userId,
        applicationId,
      });

    if (!ExistApplicationUserFlow) {
      //addnewFlow...
      //getFlowByCompanyId
      const Flow = await this.ApplicationFlowModel.findOne({
        companyId: companyId,
      });
      if (Flow) {
        const useflow = [];

        Flow.flow.map((f) => {
          useflow.push({
            ...f,
            status: 'pending',
            statusDate: moment().format('MMMM Do, YYYY, hh:mm a'),
          });
        });

        if (useflow.length > 0) {
          const Stortedflows = _.orderBy(useflow, 'order', 'asc');
          Stortedflows[0].status = 'init';
          const newApplicationUserFlow =
            await this.ApplicationUserflowModel.create({
              userId,
              applicationId: applicationId,
              ApplicationuserFlow: Stortedflows,
            });

          newApplicationUserFlow.save();

          const notifMember = {
            avatarIcon: 'Layers',
            color: 'light-info',
            type: 'Flow',
            link: '',
            avatarContent: '',
            img: '',
            title: 'Your User Flow is Runing ',
            subtitle: 'User Flow is Runing ' + Stortedflows[0].taskName,
          };
          await this.notificationService.addNotif(userId, notifMember);

          //update cooptation currentTask
          await this.ApplicationModule.findByIdAndUpdate(applicationId, {
            currentTask: Stortedflows[0].taskName,
          });

          return {
            message: `The ApplicationUserFlows insected and cooptation updated`,
          };
        } else {
          throw new HttpException(
            'No flow for this Company',
            HttpStatus.NOT_FOUND,
          );
        }
      } else {
        throw new HttpException(
          'No flow for this Company',
          HttpStatus.NOT_FOUND,
        );
      }
    } else {
      const coopt = await this.ApplicationModule.findById(applicationId);
      if (coopt) {
        const cooptFlow = await this.ApplicationUserflowModel.find({
          applicationId: applicationId,
        });

        if (cooptFlow) {
          const currentFlow = cooptFlow[0]?.ApplicationuserFlow?.find(
            (elm) => elm.taskName === coopt.currentTask,
          );
          if (currentFlow) {
            if (currentFlow.status === 'done') {
              //update ApplicationuserFlowbyOrder
              const FlowtoUpdate = cooptFlow[0]?.ApplicationuserFlow?.find(
                (elm) => Number(elm.order) === Number(currentFlow.order) + 1,
              );
              if (FlowtoUpdate) {
                const FlowUpdate = {
                  ...FlowtoUpdate,
                  order: String(Number(currentFlow.order) + 1),
                  status: 'init',
                  statusDate: moment().format('MMMM Do, YYYY, hh:mm a'),
                };
                const ApplicationUserflow =
                  await this.ApplicationUserflowModel.updateOne(
                    { applicationId: applicationId },
                    { $set: { 'ApplicationuserFlow.$[t]': FlowUpdate } },
                    {
                      arrayFilters: [
                        { 't.order': String(Number(currentFlow.order) + 1) },
                      ],
                    },
                  );

                const notifMember = {
                  avatarIcon: 'Layers',
                  color: 'light-info',
                  type: 'Flow',
                  link: '',
                  avatarContent: '',
                  img: '',
                  title: 'New Flow is Runing ',
                  subtitle:
                    'Your Current Flow is Runing ' + FlowUpdate.taskName,
                };
                await this.notificationService.addNotif(userId, notifMember);

                //upadte cooptaion (currentTask)
                await this.ApplicationModule.findByIdAndUpdate(applicationId, {
                  currentTask: FlowtoUpdate.taskName,
                });
                return {
                  message: `the current flow is ${FlowtoUpdate?.taskName}`,
                };
              } else {
                throw new HttpException(
                  'No Flow To Run the current flow is the last one ',
                  HttpStatus.NOT_FOUND,
                );
              }
            } else {
              return {
                message: `the current flow ${currentFlow?.taskName} is in ${currentFlow?.status}`,
              };
            }
          } else {
            throw new HttpException(
              'No Flow for this Cooptation hint:TaskName',
              HttpStatus.NOT_FOUND,
            );
          }
        } else {
          throw new HttpException(
            'No Flow for this Cooptation',
            HttpStatus.NOT_FOUND,
          );
        }
      } else {
        throw new HttpException('No Cooptation Found ', HttpStatus.NOT_FOUND);
      }
    }
  }

  async updateApplicationUserflow(
    id: string,
    CreateApplicationUserflowDTO: CreateApplicationUserflowDTO,
  ): Promise<any> {
    const ApplicationUserflow = await this.ApplicationUserflowModel.findById(
      id,
    );

    if (ApplicationUserflow) {
      const newApplicationUserflow =
        await this.ApplicationUserflowModel.findByIdAndUpdate(
          ApplicationUserflow._id,
          {
            ApplicationuserFlow:
              CreateApplicationUserflowDTO.ApplicationuserFlow ||
              ApplicationUserflow.ApplicationuserFlow,
          },
        );

      return newApplicationUserflow;
    } else {
      throw new HttpException(
        'ApplicationUserflow Not exist',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  async updateApplicationUserflowByOrderandName(
    applicationId: string,
    taskname: string,
    order: string,
    flow: flow,
  ): Promise<any> {
    const ApplicationUserflow = await this.ApplicationUserflowModel.updateOne(
      { applicationId: applicationId },
      {
        $set: {
          'ApplicationuserFlow.$[t]': flow,
        },
      },
      { arrayFilters: [{ 't.taskName': taskname, 't.order': order }] },
    );

    if (ApplicationUserflow) {
      return ApplicationUserflow;
    } else {
      throw new HttpException(
        'ApplicationUserflow not found',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  async deleteApplicationUserflow(
    id: string,
  ): Promise<ApplicationUserflow | undefined> {
    const ApplicationUserflow =
      await this.ApplicationUserflowModel.findOneAndDelete({ _id: id });
    if (!ApplicationUserflow) {
      throw new HttpException(
        'ApplicationUserflow Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return ApplicationUserflow;
    }
  }

  async findApplicationUserflows(): Promise<any | undefined> {
    const ApplicationUserflow =
      await this.ApplicationUserflowModel.find().populate({
        path: 'userId',
      });
    if (!ApplicationUserflow) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return ApplicationUserflow;
    }
  }

  async findApplicationUserflowByCompanyId(
    companyId: string,
  ): Promise<any | undefined> {
    const ApplicationUserflow = await this.ApplicationUserflowModel.find({
      company: companyId,
    }).sort({ date: -1 });

    if (!ApplicationUserflow) {
      throw new HttpException(
        'ApplicationUserflow Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return ApplicationUserflow;
    }
  }

  async findApplicationUserflowByCoopId(
    applicationId: string,
  ): Promise<any | undefined> {
    const ApplicationUserflow = await this.ApplicationUserflowModel.findOne({
      applicationId: applicationId,
    });

    if (!ApplicationUserflow) {
      throw new HttpException(
        'ApplicationUserflow Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return ApplicationUserflow;
    }
  }

  async findApplicationUserflowByUserId(
    userId: string,
  ): Promise<any | undefined> {
    const ApplicationUserflow = await this.ApplicationUserflowModel.find({
      userId: userId,
    }).populate({
      path: 'userId',
      select: 'profileData',
    });

    if (!ApplicationUserflow) {
      throw new HttpException(
        'ApplicationUserflow Not Found ',
        HttpStatus.NOT_FOUND,
      );
    } else {
      return ApplicationUserflow;
    }
  }

  async findApplicationUserflowById(id: string): Promise<any | undefined> {
    const ApplicationUserflow = await this.ApplicationUserflowModel.findById({
      _id: id,
    }).populate({
      path: 'userId',
      select: 'profileData',
    });
    if (!ApplicationUserflow) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return ApplicationUserflow;
    }
  }
}
