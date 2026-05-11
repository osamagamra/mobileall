import { CacheInterceptor } from '@nestjs/cache-manager';
import { ExecutionContext, Injectable } from '@nestjs/common';

@Injectable()
export class CustomCacheInterceptor extends CacheInterceptor {
  // Exclut les routes qui retournent des fichiers binaires (sendFile / stream)
  // car @Res() court-circuite NestJS et la valeur retournée est undefined
  protected readonly EXCLUDED_PATHS = [
    '/api/upload/',
    '/api/compteresultat/add/DashCompRes',
    '/api/notifcation',  // données temps-réel, jamais mettre en cache
  ];

  trackBy(context: ExecutionContext): string | undefined {
    const request = context.switchToHttp().getRequest();
    const path: string = request.url ?? '';
    if (this.EXCLUDED_PATHS.some((p) => path.startsWith(p))) {
      return undefined; // undefined = pas de cache pour cette route
    }
    return super.trackBy(context);
  }
}
