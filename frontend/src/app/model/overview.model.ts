export interface AdminOverview {
    registeredUsers: number,
    blockedTracks: number, 
    unreadMessages: number,
    activeRooms: number
}

export interface UserOverview {
    totalUsers: number,
    activeUsers: number,
    suspendedUsers: number,
    administrators: number
}