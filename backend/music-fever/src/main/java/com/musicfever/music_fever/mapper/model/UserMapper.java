package com.musicfever.music_fever.mapper.model;

import com.musicfever.music_fever.dto.user.ActiveUserDTO;
import com.musicfever.music_fever.dto.user.AdminUserDTO;
import com.musicfever.music_fever.dto.user.UserDTO;
import com.musicfever.music_fever.model.UserEntity;
import com.musicfever.music_fever.utils.FormatUtils;

import java.util.Collection;
import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", imports = {FormatUtils.class})
public interface UserMapper {
    @Mapping(target = "isAdmin", ignore = true)
    ActiveUserDTO toPrincipalDTO(UserEntity user);
    
    List<ActiveUserDTO> toPrincipalDTOs(Collection<UserEntity> users);

    @Mapping(target = "email", ignore = true)
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "profilePicture", ignore = true)
    @Mapping(target = "roles", ignore = true)
    @Mapping(target = "musicProvider", ignore = true)
    @Mapping(target = "accountCreatedDate", ignore = true)
    @Mapping(target = "userQueue", ignore = true)
    @Mapping(target = "activeRoom", ignore = true)
    @Mapping(target = "status", constant = "ACTIVE")
    UserEntity toDomain(ActiveUserDTO userDTO);

    @Mapping(target = "isAdmin", ignore = true)
    @Mapping(target = "accountCreatedDate", ignore = true)
    UserDTO toDTO(UserEntity user);

    @Mapping(
        target = "role",
        expression = "java(user.getRoles().contains(\"ADMIN\") ? \"ADMIN\" : \"USER\")"
    )
    @Mapping(target = "accountCreatedDate", expression = "java(FormatUtils.formatDate(user.getAccountCreatedDate()))")
    AdminUserDTO toAdminDTO(UserEntity user);
    
}
