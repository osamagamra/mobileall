export type CooptNoeudDTO = {
  userId: string;
  parentId: string; // ref mongo
  listOfChildIdProfile: string[]; // ref mongo
  listOfChildIdOffer: string[]; // ref mongo
  isRoot: boolean;
  type: string;
  offerId: string; // ref mongo
};
