import { supabase } from './supabaseClient';
import { fetchTableLocalFirst } from './localDataClient';

export const spacesService = {
    async getSpaces(subProjectId = null) {
        const { data, error } = await fetchTableLocalFirst('Espacio_Elemento', {
            filter: (row) => subProjectId ? row.subProject_id === subProjectId : (row.subProject_id === null || row.subProject_id === undefined),
            sort: (a, b) => String(a?.nombre || '').localeCompare(String(b?.nombre || '')),
            fallback: () => {
                let query = supabase
                    .from('Espacio_Elemento')
                    .select('id, nombre, tipo, apellido, piso, level_id, area, area_category, subProject_id, componentes, categoria_uso, parent_espacio_id, phase')
                    .order('nombre', { ascending: true });
                return subProjectId ? query.eq('subProject_id', subProjectId) : query.is('subProject_id', null);
            }
        });
        if (error) throw error;
        return data || [];
    },
    async getTemplates() {
        const { data, error } = await fetchTableLocalFirst('Espacio_Elemento', {
            filter: (row) => row.subProject_id === null || row.subProject_id === undefined,
            sort: (a, b) => String(a?.nombre || '').localeCompare(String(b?.nombre || '')),
            fallback: () => supabase
                .from('Espacio_Elemento')
                .select('id, nombre, tipo, apellido, piso, level_id, area, area_category, componentes, categoria_uso, parent_espacio_id, phase')
                .is('subProject_id', null)
                .order('nombre', { ascending: true })
        });
        if (error) throw error;
        return data || [];
    },
    async getBySubProject(subProjectId) {
        const { data, error } = await fetchTableLocalFirst('Espacio_Elemento', {
            filter: (row) => row.subProject_id === subProjectId,
            sort: (a, b) => String(a?.nombre || '').localeCompare(String(b?.nombre || '')),
            fallback: () => supabase
                .from('Espacio_Elemento')
                .select('id, nombre, tipo, apellido, piso, level_id, area, area_category, componentes, subProject_id, categoria_uso, parent_espacio_id, phase')
                .eq('subProject_id', subProjectId)
                .order('nombre', { ascending: true })
        });
        if (error) throw error;
        return data || [];
    },
    async getSpaceDetails(espacioId) {
        const { data, error } = await fetchTableLocalFirst('Espacio_Elemento', {
            filter: (row) => row.id === espacioId,
            fallback: async () => {
                const res = await supabase
                    .from('Espacio_Elemento')
                    .select('id, nombre, tipo, piso, level_id, area, area_category, componentes, apellido, categoria_uso, parent_espacio_id, phase')
                    .eq('id', espacioId)
                    .single();
                return { data: res.data ? [res.data] : [], error: res.error };
            }
        });
        if (error) throw error;
        return data?.[0] || null;
    },
    async updateSpace(espacioId, updates) {
        const { data, error } = await supabase
            .from('Espacio_Elemento')
            .update(updates)
            .eq('id', espacioId)
            .select();
        if (error) throw error;
        return data[0];
    },
    async createSpace(spaceData) {
        const { data, error } = await supabase
            .from('Espacio_Elemento')
            .insert([spaceData])
            .select();
        if (error) throw error;
        return data[0];
    },
    async deleteSpace(espacioId) {
        const { error } = await supabase
            .from('Espacio_Elemento')
            .delete()
            .eq('id', espacioId);
        if (error) throw error;
        return true;
    },
    async getAllSpacesAndElements(subProjectId = null) {
        const { data, error } = await fetchTableLocalFirst('Espacio_Elemento', {
            filter: subProjectId ? (row) => row.subProject_id === subProjectId : null,
            sort: (a, b) => {
                const tipoCmp = String(a?.tipo || '').localeCompare(String(b?.tipo || ''));
                if (tipoCmp !== 0) return tipoCmp;
                return String(a?.nombre || '').localeCompare(String(b?.nombre || ''));
            },
            fallback: () => {
                let query = supabase
                    .from('Espacio_Elemento')
                    .select('id, nombre, tipo, apellido, piso, level_id, area, area_category, subProject_id, componentes, categoria_uso, parent_espacio_id, phase')
                    .order('tipo', { ascending: true })
                    .order('nombre', { ascending: true });
                return subProjectId ? query.eq('subProject_id', subProjectId) : query;
            }
        });
        if (error) throw error;
        return data || [];
    },
    async getProjectSpaces(projectId) {
        // Filtrar subProjects por project_id (ahora que la columna existe)
        const { data: subProjs, error: subProjError } = await supabase
            .from('subProjects')
            .select('id')
            .eq('project_id', projectId);
        
        if (subProjError) throw subProjError;
        
        if (!subProjs || subProjs.length === 0) return [];
        
        const subProjIds = subProjs.map(sp => sp.id);
        
        // Then get all spaces for those subProjects
        const { data, error } = await supabase
            .from('Espacio_Elemento')
            .select('id, nombre, tipo, apellido, piso, level_id, area, area_category, subProject_id, componentes, categoria_uso, parent_espacio_id, phase')
            .in('subProject_id', subProjIds)
            .order('tipo', { ascending: true })
            .order('nombre', { ascending: true });

        if (error) throw error;
        return data || [];
    }
};


