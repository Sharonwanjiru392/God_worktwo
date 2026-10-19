import api from './api';

// Get all teams
export const getTeams = async () => {
    const response = await api.get('/teams');
    return response.data;
};

// Get one team
export const getTeamById = async (id) => {
    const response = await api.get(`/teams/${id}`);
    return response.data;
};

// Create a team
export const createTeam = async (teamData) => {
    const response = await api.post('/teams', teamData);
    return response.data;
};

// Update a team
export const updateTeam = async (id, teamData) => {
    const response = await api.patch(`/teams/${id}`, teamData);
    return response.data;
};

// Deactivate a team
export const deactivateTeam = async (id) => {
    const response = await api.patch(`/teams/${id}/deactivate`);
    return response.data;
};

// Assign agents to a team
export const assignTeamMembers = async (id, agent_ids) => {
    const response = await api.post(`/teams/${id}/members`, {
        agent_ids,
    });

    return response.data;
};

// Remove an agent from a team
export const removeTeamMember = async (teamId, agentId) => {
    const response = await api.delete(
        `/teams/${teamId}/members/${agentId}`
    );

    return response.data;
};

// Assign or clear the team leader
export const updateTeamLeader = async (
    teamId,
    team_leader_user_id
) => {
    const response = await api.patch(`/teams/${teamId}/leader`, {
        team_leader_user_id,
    });

    return response.data;
};

// Assign multiple managers to a team
export const assignTeamManagers = async (
    teamId,
    manager_user_ids
) => {
    const response = await api.post(
        `/teams/${teamId}/managers`,
        {
            manager_user_ids,
        }
    );

    return response.data;
};

// Remove one manager from a team
export const removeTeamManager = async (
    teamId,
    userId
) => {
    const response = await api.delete(
        `/teams/${teamId}/managers/${userId}`
    );

    return response.data;
};
