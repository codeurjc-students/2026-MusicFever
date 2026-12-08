import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { RoomService } from '../services/room.services';

export const roomGuard: CanActivateFn = () => {
    const roomService = inject(RoomService);
    const router = inject(Router);

    return roomService.getActiveRoomCode().pipe(
        map(room => room
            ? router.createUrlTree(['/rooms', room.code])
            : true
        )
    );
};