import { Injectable } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { SearchNavBar, SearchNavBarDocument } from './searchbar.schema';
import { SearchnavbarDTO, SearchObj } from './dtos/searchnavbar.dtos';
import { HttpException } from '@nestjs/common/exceptions';
import { HttpStatus } from '@nestjs/common/enums';
import { NavBookService } from 'src/navbookmarks/navbookmarks.service';
import { isEmpty, isNil } from 'lodash';

@Injectable()
export class SearchNavBarService {
  constructor(
    @InjectModel('SearchNavBar')
    private readonly SearchNavBarwModel: Model<SearchNavBarDocument>,
    private readonly navBookService: NavBookService,
  ) {}

  async addSearchNavBar(createSearchNavBarDTO: SearchnavbarDTO): Promise<any> {
    const ancienSearchNavBar = await this.SearchNavBarwModel.findOne({
      groupTitle: createSearchNavBarDTO.groupTitle,
      searchLimit: createSearchNavBarDTO.searchLimit,
    });

    if (!ancienSearchNavBar) {
      const data = await this.SearchNavBarwModel.create(createSearchNavBarDTO);

      return data;
    } else {
      throw new HttpException(
        'SearchNavBar already exist',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async findsearchNav(): Promise<any | undefined> {
    const SearchNavBar = await this.SearchNavBarwModel.find();
    if (!SearchNavBar) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return SearchNavBar;
    }
  }

  async deletesearchnavbar(id: string): Promise<SearchNavBar | undefined> {
    const searchnavbar = await this.SearchNavBarwModel.findOneAndDelete({
      _id: id,
    });
    if (!searchnavbar) {
      throw new HttpException('searchnavbar Not Found ', HttpStatus.NOT_FOUND);
    } else {
      return searchnavbar;
    }
  }

  async updatesearchnavbarByTitle(
    id: string,
    title: string,
    searchnavbarDTO: SearchObj,
  ): Promise<any> {
    const searchnavbar = await this.SearchNavBarwModel.updateOne(
      { _id: id },
      { $set: { 'data.$[t]': searchnavbarDTO } },
      { arrayFilters: [{ 't.title': title }] },
    );

    await this.navBookService.updateFavorite(title, searchnavbarDTO);

    if (searchnavbar) {
      return searchnavbar;
    } else {
      throw new HttpException('searchnavbar not found', HttpStatus.NOT_FOUND);
    }
  }

  async deletesearchnavbarByTitle(
    id: string,
    title: string,
  ): Promise<SearchNavBar | undefined> {
    const searchnavbar = await this.SearchNavBarwModel.findOneAndUpdate(
      { _id: id },
      { $pull: { data: { title } } },
      { new: true },
    );

    if (searchnavbar) {
      return searchnavbar;
    } else {
      throw new HttpException('searchnavbar not found', HttpStatus.NOT_FOUND);
    }
  }

  async addDataObj(
    id: string,
    searchnavbarDTO: SearchObj,
  ): Promise<SearchNavBar | undefined> {
    const existingData = await this.SearchNavBarwModel.findOne({ _id: id });

    if (!existingData) {
      return undefined;
    }

    const existingTitleObj = existingData.data.find(
      (obj: any) => obj.title === searchnavbarDTO.title,
    );

    if (existingTitleObj) {
      throw new HttpException('Title must be unique', HttpStatus.BAD_REQUEST);
    }

    const searchnavbar = await this.SearchNavBarwModel.findOneAndUpdate(
      { _id: id },
      {
        $push: {
          data: { ...searchnavbarDTO, id: existingData.data.length + 1 },
        },
        $set: { [`title.${searchnavbarDTO.title}`]: searchnavbarDTO },
      },
      { new: true },
    );

    return searchnavbar;
  }

  async findNavByTitleAndGroup(
    filter: any,
  ): Promise<SearchNavBar[] | undefined> {
    const { title, groupTitle } = filter;

    // Si le filtre ne spécifie ni titre ni groupe de titre, renvoyer toutes les données
    if (isNil(groupTitle) || isEmpty(groupTitle)) {
      throw new HttpException(
        'groupeTitle is mandatory!',
        HttpStatus.BAD_REQUEST,
      );
    }

    const aggregationPipeline = [];

    // Ajouter la phase de désenroulement
    aggregationPipeline.push({
      $unwind: {
        path: '$data',
        preserveNullAndEmptyArrays: true,
      },
    });

    // Ajouter la phase de correspondance pour le titre si fourni
    if (title) {
      aggregationPipeline.push({
        $match: {
          'data.title': {
            $regex: `.*${filter?.title ?? ''}.*`,
            $options: 'i',
          },
        },
      });
    }

    // Ajouter la phase de correspondance pour le groupe de titre si fourni
    aggregationPipeline.push({
      $match: {
        groupTitle: groupTitle,
      },
    });

    // Ajouter la phase de regroupement
    aggregationPipeline.push({
      $group: {
        _id: '$_id',
        groupTitle: { $first: '$groupTitle' },
        searchLimit: { $first: '$searchLimit' },
        data: {
          $push: '$data',
        },
      },
    });

    const searchNavbar = await this.SearchNavBarwModel.aggregate(
      aggregationPipeline,
    );

    if (!searchNavbar || searchNavbar.length === 0) {
      throw new HttpException('No Data Found', HttpStatus.NOT_FOUND);
    } else {
      return searchNavbar;
    }
  }

  async findSearchNavfilterpages(): Promise<any | undefined> {
    const SearchNavBar = await this.SearchNavBarwModel.findOne({
      groupTitle: 'Pages',
    });
    if (!SearchNavBar) {
      throw new HttpException('Not Data Found ', HttpStatus.NOT_FOUND);
    } else {
      return SearchNavBar;
    }
  }
}
