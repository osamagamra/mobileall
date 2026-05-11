export class notif {
  id: string;
  avatarIcon: string;
  color: string;
  avatarContent: string;
  img: string;
  title: string;
  subtitle: string;
  isOpened: boolean;
  date: string;
  link: string;
  type: string;
}
export class notificationDTO {
  userId: string;
  list: notif[];
}
