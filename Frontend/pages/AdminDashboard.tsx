import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { UserRole, Employee, Project, StepStatus, Lead } from '../types';
import {
  Search, Plus, PhoneCall, ArrowRight, FileSpreadsheet, Pencil, Trash2, Briefcase,
  MapPin, Mail, User, Shield, CheckCircle, XCircle, BarChart3, TrendingUp, Users,
  AlertCircle, Settings2, ShieldCheck, Filter, Download, ChevronRight,
  IndianRupee, PieChart, Calendar, Box, Eye, EyeOff, Star, ChevronDown
} from 'lucide-react';
import { apiFetch } from '../services/apiClient';
import { ensureProjectSteps, getWorkflowSteps } from '../services/workflowEngine';
import { ensureClientFolder } from '../services/documentService';
import { calculateQuotationTotals } from '../services/quotationCalc';

interface AdminDashboardProps {
  projects: Project[];
  onSelectProject: (id: string) => void;
  view: AdminView;
  onUpdateProject?: (p: Project) => void;
}

type AdminView = 'overview' | 'projects' | 'leads' | 'employees' | 'materials' | 'street_lights' | 'reviews' | 'plant_types' | 'workflow' | 'mapping' | 'finance' | 'reports' | 'audit';

type ReviewRow = { id: number; customerName: string; rating: number; reviewText: string; imageData?: string | null; isActive: boolean; createdAt?: string };

type AdminStructuresResponse = { tableName?: string; columns?: string[]; rows?: Record<string, any>[] };

type ProjectReportStatus = 'PENDING' | 'ONGOING' | 'COMPLETED';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ projects, onSelectProject, view, onUpdateProject }) => {
  const navigate = useNavigate();
  const toast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    window.dispatchEvent(new CustomEvent('app-toast', { detail: { message, type } }));
  };

  const [searchParams] = useSearchParams();
  const globalSearchQuery = searchParams.get('q') || '';

  const authToken = localStorage.getItem('auth_token') || '';
  const [leads, setLeads] = useState<Lead[]>([
    { id: 'L-101', name: 'Rohan Verma', phone: '9876543210', city: 'Dehradun', source: 'Facebook', status: 'NEW', createdAt: '2024-03-20' },
    { id: 'L-102', name: 'Sita Ram', phone: '9123456789', city: 'Haldwani', source: 'Referral', status: 'QUALIFIED', createdAt: '2024-03-19' },
  ]);
  const [adminProjectSearch, setAdminProjectSearch] = useState('');
  const [adminProjectStatusTab, setAdminProjectStatusTab] = useState<'PENDING' | 'ONGOING' | 'COMPLETED'>('PENDING');
  const [overviewTeamId, setOverviewTeamId] = useState<string>('ALL');
  const [overviewState, setOverviewState] = useState<string>('ALL');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [empLoading, setEmpLoading] = useState(false);
  const [empError, setEmpError] = useState('');
  const [empSearch, setEmpSearch] = useState('');
  const [empFilterState, setEmpFilterState] = useState<string>('ALL');
  const [empFilterCity, setEmpFilterCity] = useState<string>('ALL');
  const [empFilterRole, setEmpFilterRole] = useState<UserRole | 'ALL'>('ALL');
  const [showCreateEmp, setShowCreateEmp] = useState(false);
  const [showViewEmp, setShowViewEmp] = useState(false);
  const [showEditEmp, setShowEditEmp] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [editEmpName, setEditEmpName] = useState('');
  const [editEmpEmail, setEditEmpEmail] = useState('');
  const [editEmpRole, setEditEmpRole] = useState<UserRole>(UserRole.AGENT);
  const [editEmpCity, setEditEmpCity] = useState('');
  const [editEmpState, setEditEmpState] = useState('');
  const [editEmpStates, setEditEmpStates] = useState<string[]>([]);
  const [editEmpCities, setEditEmpCities] = useState<string[]>([]);
  const [editEmpTeamIds, setEditEmpTeamIds] = useState<string[]>([]);
  const [editEmpMobile, setEditEmpMobile] = useState('');
  const [editEmpStatus, setEditEmpStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [editEmpPassword, setEditEmpPassword] = useState('');
  const [editEmpPasswordConfirm, setEditEmpPasswordConfirm] = useState('');
  const [editEmpPasswordLoading, setEditEmpPasswordLoading] = useState(false);
  const [showEditEmpPassword, setShowEditEmpPassword] = useState(false);
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpEmail, setNewEmpEmail] = useState('');
  const [newEmpPassword, setNewEmpPassword] = useState('');
  const [showNewEmpPassword, setShowNewEmpPassword] = useState(false);
  const [newEmpRole, setNewEmpRole] = useState<UserRole>(UserRole.AGENT);
  const [newEmpCategory, setNewEmpCategory] = useState('Agent-1');
  const [newEmpCategories, setNewEmpCategories] = useState<string[]>(['Agent-1']);
  const [newEmpCity, setNewEmpCity] = useState('');
  const [newEmpState, setNewEmpState] = useState('');
  const [newEmpStates, setNewEmpStates] = useState<string[]>([]);
  const [newEmpCities, setNewEmpCities] = useState<string[]>([]);
  const [newEmpMobile, setNewEmpMobile] = useState('');
  const [newEmpTeamId, setNewEmpTeamId] = useState<string>('');
  const [newEmpTeamIds, setNewEmpTeamIds] = useState<string[]>([]);

  const [newEmpStateOpen, setNewEmpStateOpen] = useState(false);
  const [newEmpCityOpen, setNewEmpCityOpen] = useState(false);
  const [newEmpTeamOpen, setNewEmpTeamOpen] = useState(false);
  const [newEmpCategoryOpen, setNewEmpCategoryOpen] = useState(false);

  const [editEmpStateOpen, setEditEmpStateOpen] = useState(false);
  const [editEmpCityOpen, setEditEmpCityOpen] = useState(false);
  const [editEmpTeamOpen, setEditEmpTeamOpen] = useState(false);

  const newEmpStateRef = useRef<HTMLDivElement | null>(null);
  const newEmpCityRef = useRef<HTMLDivElement | null>(null);
  const newEmpTeamRef = useRef<HTMLDivElement | null>(null);
  const newEmpCategoryRef = useRef<HTMLDivElement | null>(null);

  const editEmpStateRef = useRef<HTMLDivElement | null>(null);
  const editEmpCityRef = useRef<HTMLDivElement | null>(null);
  const editEmpTeamRef = useRef<HTMLDivElement | null>(null);

  const normalizeMobile10 = (v: string) => String(v || '').replace(/\D/g, '').slice(0, 10);

  const toggleInList = (list: string[], value: string) => {
    const v = String(value || '').trim();
    if (!v) return list;
    return list.includes(v) ? list.filter(x => x !== v) : [...list, v];
  };

  useEffect(() => {
    if (view === 'projects') {
      if (adminProjectSearch !== globalSearchQuery) {
        setAdminProjectSearch(globalSearchQuery);
      }
    } else if (view === 'mapping') {
      if (locSearch !== globalSearchQuery) {
        setLocSearch(globalSearchQuery);
      }
    }
  }, [view, globalSearchQuery]);

  useEffect(() => {
    const onDocDown = (ev: MouseEvent) => {
      const target = ev.target as any;
      const refs = [newEmpStateRef, newEmpCityRef, newEmpTeamRef, newEmpCategoryRef, editEmpStateRef, editEmpCityRef, editEmpTeamRef];
      const inside = refs.some(r => r.current && r.current.contains(target));
      if (inside) return;
      setNewEmpStateOpen(false);
      setNewEmpCityOpen(false);
      setNewEmpTeamOpen(false);
      setNewEmpCategoryOpen(false);
      setEditEmpStateOpen(false);
      setEditEmpCityOpen(false);
      setEditEmpTeamOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, []);

  const [locations, setLocations] = useState<{ id: string; state: string; city: string; teamId?: string | null; teamName?: string | null; isActive: boolean }[]>([]);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [locState, setLocState] = useState('');
  const [locCity, setLocCity] = useState('');
  const [locTeamName, setLocTeamName] = useState('');

  const [showAssignTeamEmployees, setShowAssignTeamEmployees] = useState(false);
  const [showAssignTeamForm, setShowAssignTeamForm] = useState(false);
  const [assignTeamEmp, setAssignTeamEmp] = useState<Employee | null>(null);
  const [showAssignTeamEmpView, setShowAssignTeamEmpView] = useState(false);
  const [assignTeamEmpView, setAssignTeamEmpView] = useState<Employee | null>(null);
  const [assignTeamRole, setAssignTeamRole] = useState<UserRole>(UserRole.AGENT);
  const [assignTeamCategory, setAssignTeamCategory] = useState('Agent-1');
  const [assignTeamStates, setAssignTeamStates] = useState<string[]>([]);
  const [assignTeamCities, setAssignTeamCities] = useState<string[]>([]);
  const [assignTeamTeamIds, setAssignTeamTeamIds] = useState<string[]>([]);
  const [assignTeamSaving, setAssignTeamSaving] = useState(false);
  const [assignTeamError, setAssignTeamError] = useState('');
  const [locSearch, setLocSearch] = useState('');

  const [showEditLocation, setShowEditLocation] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ id: string; state: string; city: string; teamName?: string | null; isActive: boolean } | null>(null);
  const [editLocState, setEditLocState] = useState('');
  const [editLocCity, setEditLocCity] = useState('');
  const [editLocTeamName, setEditLocTeamName] = useState('');
  const [editLocActive, setEditLocActive] = useState(true);

  const [showAssignTasks, setShowAssignTasks] = useState(false);
  const [assignProjectId, setAssignProjectId] = useState('');
  const [assignmentsDraft, setAssignmentsDraft] = useState<Record<string, string>>({});
  const [assignSaveError, setAssignSaveError] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);
  const [bypassApprovedDraft, setBypassApprovedDraft] = useState(false);

  const [workflowProjectId, setWorkflowProjectId] = useState('');

  const [showProjectTeamAssign, setShowProjectTeamAssign] = useState(false);
  const [projectTeamAssignProjectId, setProjectTeamAssignProjectId] = useState('');
  const [projectTeamIdDraft, setProjectTeamIdDraft] = useState('');
  const [projectRoleDraft, setProjectRoleDraft] = useState<Record<string, string>>({});
  const [projectTeamAssignError, setProjectTeamAssignError] = useState('');
  const [projectTeamAssignSaving, setProjectTeamAssignSaving] = useState(false);

  const [teams, setTeams] = useState<{ id: string; name: string; city: string; state?: string; isActive: boolean; createdAt?: string }[]>([]);
  const [teamMembers, setTeamMembers] = useState<{ teamId: string; userId: string; name: string; role: UserRole; agentCategory?: string; city?: string; status?: string }[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState('');
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamCity, setTeamCity] = useState('');
  const [teamState, setTeamState] = useState('');
  const [showEditTeamMembers, setShowEditTeamMembers] = useState<{ open: boolean; teamId: string; teamName: string }>({ open: false, teamId: '', teamName: '' });
  const [teamMemberDraft, setTeamMemberDraft] = useState<Record<string, boolean>>({});

  const [materials, setMaterials] = useState<{ id: string; name: string; category: string; price: number; gstPercent: number; isActive: boolean }[]>([]);
  const [materialOptions, setMaterialOptions] = useState<{ id: string; materialId: string; name: string; price?: number | null; ratePerWatt?: number | null; isActive: boolean }[]>([]);
  const [matLoading, setMatLoading] = useState(false);
  const [matError, setMatError] = useState('');

  const [streetLightLoading, setStreetLightLoading] = useState(false);
  const [streetLightError, setStreetLightError] = useState('');

  const [streetLightsColumns, setStreetLightsColumns] = useState<string[]>([]);
  const [streetLightsRows, setStreetLightsRows] = useState<Record<string, any>[]>([]);

  const [waterHeaterLoading, setWaterHeaterLoading] = useState(false);
  const [waterHeaterError, setWaterHeaterError] = useState('');
  const [waterHeatersColumns, setWaterHeatersColumns] = useState<string[]>([]);
  const [waterHeatersRows, setWaterHeatersRows] = useState<Record<string, any>[]>([]);

  const [showEditWaterHeater, setShowEditWaterHeater] = useState(false);
  const [waterHeaterEditRow, setWaterHeaterEditRow] = useState<Record<string, any> | null>(null);
  const [waterHeaterDraft, setWaterHeaterDraft] = useState<Record<string, string>>({});

  const [showEditStreetLight, setShowEditStreetLight] = useState(false);
  const [streetLightEditRow, setStreetLightEditRow] = useState<Record<string, any> | null>(null);
  const [streetLightDraft, setStreetLightDraft] = useState<Record<string, string>>({});

  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [showCreateReview, setShowCreateReview] = useState(false);
  const [showViewReview, setShowViewReview] = useState(false);
  const [reviewMode, setReviewMode] = useState<'create' | 'edit'>('create');
  const [editReviewId, setEditReviewId] = useState<number | null>(null);
  const [selectedReview, setSelectedReview] = useState<ReviewRow | null>(null);
  const [reviewRatingFilter, setReviewRatingFilter] = useState<number | 'ALL'>('ALL');
  const [reviewCustomerName, setReviewCustomerName] = useState('');
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewImageData, setReviewImageData] = useState<string>('');
  const [reviewImageSize, setReviewImageSize] = useState<{ width: number; height: number } | null>(null);
  const [showReviewImageSizeAlert, setShowReviewImageSizeAlert] = useState(false);
  const [reviewImageSizeAlertText, setReviewImageSizeAlertText] = useState('');
  const [reviewActive, setReviewActive] = useState(true);

  const requiredReviewImageMinPx = 400;

  const filteredAdminReviews = useMemo(() => {
    if (reviewRatingFilter === 'ALL') return reviews;
    const minRating = Number(reviewRatingFilter || 0);
    return (reviews || []).filter(r => Number(r?.rating || 0) >= minRating);
  }, [reviews, reviewRatingFilter]);

  const [structuresColumns, setStructuresColumns] = useState<string[]>([]);
  const [structuresRows, setStructuresRows] = useState<Record<string, any>[]>([]);
  const [structuresLoading, setStructuresLoading] = useState(false);
  const [structuresError, setStructuresError] = useState('');
  const [selectedStructureId, setSelectedStructureId] = useState<string>('');
  const [structureEditRow, setStructureEditRow] = useState<Record<string, any> | null>(null);
  const [showEditStructurePrice, setShowEditStructurePrice] = useState(false);
  const [structurePriceDraft, setStructurePriceDraft] = useState<number | ''>('');
  const [structureSystemTypesDraft, setStructureSystemTypesDraft] = useState<Array<'ON_GRID' | 'OFF_GRID' | 'HYBRID' | 'ATTA_CHAKKI'>>(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI']);

  const availableEmployeeStates = useMemo(() => {
    const states = (employees || []).map(e => String((e as any)?.state || '')).filter(Boolean);
    return Array.from(new Set(states)).sort();
  }, [employees]);

  const availableEmployeeCities = useMemo(() => {
    const cities = (employees || []).map(e => String((e as any)?.city || '')).filter(Boolean);
    return Array.from(new Set(cities)).sort();
  }, [employees]);

  useEffect(() => {
    if (empFilterCity !== 'ALL') return;
    if (empFilterState === 'ALL') return;
    const cityForState = (employees || [])
      .filter(e => String((e as any)?.state || '') === empFilterState)
      .map(e => String((e as any)?.city || ''))
      .find(Boolean);
    if (!cityForState) return;
    // keep ALL; this effect only exists to keep the next list of cities stable
  }, [empFilterCity, empFilterState, employees]);

  const availableEmployeeCitiesForState = useMemo(() => {
    if (empFilterState === 'ALL') return availableEmployeeCities;
    const list = (employees || [])
      .filter(e => String((e as any)?.state || '') === empFilterState)
      .map(e => String((e as any)?.city || ''))
      .filter(Boolean);
    return Array.from(new Set(list)).sort();
  }, [availableEmployeeCities, empFilterState, employees]);

  const filteredEmployees = useMemo(() => {
    const q = String(empSearch || '').trim().toLowerCase();
    return (employees || []).filter(e => {
      const state = String((e as any)?.state || '');
      const city = String((e as any)?.city || '');
      if (empFilterState !== 'ALL' && state !== empFilterState) return false;
      if (empFilterCity !== 'ALL' && city !== empFilterCity) return false;
      if (empFilterRole !== 'ALL' && (e as any)?.role !== empFilterRole) return false;
      if (!q) return true;
      return (
        String((e as any)?.name || '').toLowerCase().includes(q) ||
        String((e as any)?.email || '').toLowerCase().includes(q) ||
        String((e as any)?.mobile || '').toLowerCase().includes(q) ||
        state.toLowerCase().includes(q) ||
        city.toLowerCase().includes(q)
      );
    });
  }, [empFilterCity, empFilterRole, empFilterState, empSearch, employees]);

  const openViewReview = useCallback((r: ReviewRow) => {
    setSelectedReview(r);
    setShowViewReview(true);
  }, []);

  const openEditReview = useCallback((r: ReviewRow) => {
    setReviewMode('edit');
    setEditReviewId(Number(r.id));
    setReviewCustomerName(String(r.customerName || ''));
    setReviewRating(Number(r.rating || 5) || 5);
    setReviewText(String(r.reviewText || ''));
    setReviewImageData(r.imageData == null ? '' : String(r.imageData));
    setReviewImageSize(null);
    setReviewActive(Boolean(r.isActive));
    setShowCreateReview(true);
  }, []);

  const loadAdminReviews = useCallback(async () => {
    if (!authToken) return;
    try {
      setReviewLoading(true);
      setReviewError('');
      const res = await apiFetch('/api/admin/reviews', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReviewError(data?.error ? String(data.error) : 'Failed to load reviews');
        return;
      }
      const list = Array.isArray(data.reviews) ? data.reviews : [];
      setReviews(
        list.map((r: any) => ({
          id: Number(r.id),
          customerName: String(r.customerName || ''),
          rating: Math.max(1, Math.min(5, Number(r.rating || 5) || 5)),
          reviewText: String(r.reviewText || ''),
          imageData: r.imageData == null ? null : String(r.imageData),
          isActive: Boolean(r.isActive),
          createdAt: r.createdAt ? String(r.createdAt) : undefined
        }))
      );
    } catch (e: any) {
      setReviewError(e?.message ? String(e.message) : 'Failed to load reviews');
    } finally {
      setReviewLoading(false);
    }
  }, [authToken]);

  const openEditWaterHeaterRow = useCallback((row: Record<string, any>) => {
    setWaterHeaterError('');
    setWaterHeaterEditRow(row);
    const nextDraft: Record<string, string> = {};
    waterHeatersColumns.forEach(col => {
      const v = row?.[col];
      nextDraft[col] = v == null ? '' : String(v);
    });
    setWaterHeaterDraft(nextDraft);
    setShowEditWaterHeater(true);
  }, [waterHeatersColumns]);

  const loadWaterHeaters = useCallback(async () => {
    if (!authToken) return;
    try {
      setWaterHeaterLoading(true);
      setWaterHeaterError('');
      const res = await apiFetch('/api/admin/water-heaters', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWaterHeaterError(data?.error ? String(data.error) : 'Failed to load water heaters');
        return;
      }
      const colsRaw = Array.isArray(data.columns) ? data.columns.map((c: any) => String(c)) : [];
      const hiddenCols = new Set([
        'id',
        'created_at',
        'createdat',
        'createdAt',
        'updated_at',
        'updatedat',
        'updatedAt'
      ].map(c => String(c).toLowerCase()));
      const cols = colsRaw.filter((c) => !hiddenCols.has(String(c).toLowerCase()));
      const rows = Array.isArray(data.rows) ? data.rows : [];
      setWaterHeatersColumns(cols);
      setWaterHeatersRows(rows);
    } catch (e: any) {
      setWaterHeaterError(e?.message ? String(e.message) : 'Failed to load water heaters');
    } finally {
      setWaterHeaterLoading(false);
    }
  }, [authToken]);

  const saveWaterHeaterRow = useCallback(async () => {
    if (!authToken) return;
    if (!waterHeaterEditRow) return;
    const id = String((waterHeaterEditRow as any)?.id ?? '').trim();
    if (!id) {
      setWaterHeaterError('Missing water heater id');
      return;
    }
    try {
      setWaterHeaterLoading(true);
      setWaterHeaterError('');
      const body: Record<string, any> = {};
      waterHeatersColumns.forEach(col => {
        body[col] = waterHeaterDraft?.[col] ?? '';
      });
      const res = await apiFetch(`/api/admin/water-heaters/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWaterHeaterError(data?.error ? String(data.error) : 'Failed to update water heater');
        return;
      }
      setShowEditWaterHeater(false);
      setWaterHeaterEditRow(null);
      setWaterHeaterDraft({});
      await loadWaterHeaters();
    } catch (e: any) {
      setWaterHeaterError(e?.message ? String(e.message) : 'Failed to update water heater');
    } finally {
      setWaterHeaterLoading(false);
    }
  }, [authToken, loadWaterHeaters, waterHeaterDraft, waterHeaterEditRow, waterHeatersColumns]);

  const deleteWaterHeaterRow = useCallback(async (row: Record<string, any>) => {
    if (!authToken) return;
    const id = String((row as any)?.id ?? '').trim();
    if (!id) {
      setWaterHeaterError('Missing water heater id');
      return;
    }
    if (!window.confirm('Delete this water heater row?')) return;
    try {
      setWaterHeaterLoading(true);
      setWaterHeaterError('');
      const res = await apiFetch(`/api/admin/water-heaters/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWaterHeaterError(data?.error ? String(data.error) : 'Failed to delete water heater');
        return;
      }
      await loadWaterHeaters();
    } catch (e: any) {
      setWaterHeaterError(e?.message ? String(e.message) : 'Failed to delete water heater');
    } finally {
      setWaterHeaterLoading(false);
    }
  }, [authToken, loadWaterHeaters]);

  const loadStructures = useCallback(async () => {
    if (!authToken) return;
    try {
      setStructuresLoading(true);
      setStructuresError('');
      const res = await apiFetch('/api/admin/structures', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data: AdminStructuresResponse = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStructuresError((data as any)?.error ? String((data as any).error) : 'Failed to load structures');
        return;
      }
      const cols = Array.isArray(data.columns) ? data.columns.map(c => String(c)) : [];
      const rows = Array.isArray(data.rows) ? data.rows : [];
      setStructuresColumns(cols);
      setStructuresRows(rows);
    } catch (e: any) {
      setStructuresError(e?.message ? String(e.message) : 'Failed to load structures');
    } finally {
      setStructuresLoading(false);
    }
  }, [authToken]);

  const selectedStructureRow = useMemo(() => {
    if (!selectedStructureId) return null;
    return structuresRows.find(r => String((r as any)?.id) === String(selectedStructureId)) || null;
  }, [selectedStructureId, structuresRows]);

  const structureLabel = useCallback((r: Record<string, any>) => {
    const candidates = ['type', 'name', 'title', 'structure_type', 'structure_name'];
    for (const c of candidates) {
      const key = structuresColumns.find(k => k.toLowerCase() === c);
      if (key && r?.[key] != null && String(r[key]).trim()) return String(r[key]);
    }
    const anyKey = structuresColumns.find(k => ['type', 'name', 'title'].some(s => k.toLowerCase().includes(s)));
    if (anyKey && r?.[anyKey] != null && String(r[anyKey]).trim()) return String(r[anyKey]);
    return String(r?.id ?? '');
  }, [structuresColumns]);

  const guessStructurePrice = useCallback((r: Record<string, any>) => {
    const preferred = ['price', 'amount', 'rate', 'cost'];
    for (const c of preferred) {
      const key = structuresColumns.find(k => k.toLowerCase() === c);
      if (key && r?.[key] != null && r?.[key] !== '') return Number(r[key]);
    }
    const anyKey = structuresColumns.find(k => ['price', 'amount', 'rate', 'cost'].some(s => k.toLowerCase().includes(s)));
    if (anyKey && r?.[anyKey] != null && r?.[anyKey] !== '') return Number(r[anyKey]);
    return null;
  }, [structuresColumns]);

  const openEditStructure = useCallback(() => {
    if (!selectedStructureRow) return;
    setStructureEditRow(selectedStructureRow);
    const currentPrice = guessStructurePrice(selectedStructureRow);
    setStructurePriceDraft(currentPrice == null || Number.isNaN(currentPrice) ? '' : Number(currentPrice));
    const raw = String((selectedStructureRow as any)?.system_type ?? (selectedStructureRow as any)?.systemType ?? 'ON_GRID,OFF_GRID,HYBRID,ATTA_CHAKKI');
    const parts = raw.split(',').map(s => String(s || '').trim().toUpperCase()).filter(Boolean);
    const allowed = new Set(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI']);
    const picked = parts.filter(p => allowed.has(p)) as any;
    setStructureSystemTypesDraft(picked.length > 0 ? picked : (['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI'] as any));
    setShowEditStructurePrice(true);
  }, [guessStructurePrice, selectedStructureRow]);

  const saveStructurePrice = useCallback(async () => {
    if (!authToken) return;
    const row = structureEditRow || selectedStructureRow;
    if (!row) return;
    try {
      setStructuresLoading(true);
      setStructuresError('');
      const id = String((row as any)?.id || '').trim();
      if (!id) {
        setStructuresError('Missing structure id');
        return;
      }
      const price = structurePriceDraft === '' ? null : Number(structurePriceDraft);
      if (price == null || Number.isNaN(price)) {
        setStructuresError('Invalid price');
        return;
      }

      const res = await apiFetch(`/api/admin/structures/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ price, system_type: (structureSystemTypesDraft && structureSystemTypesDraft.length > 0 ? structureSystemTypesDraft.join(',') : 'ON_GRID,OFF_GRID,HYBRID,ATTA_CHAKKI') })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStructuresError(data?.error ? String(data.error) : 'Failed to update structure price');
        return;
      }

      await loadStructures();
      setShowEditStructurePrice(false);
      setStructureEditRow(null);
      toast('Structure price updated', 'success');
    } catch (e: any) {
      setStructuresError(e?.message ? String(e.message) : 'Failed to update structure price');
    } finally {
      setStructuresLoading(false);
    }
  }, [authToken, loadStructures, selectedStructureRow, structureEditRow, structurePriceDraft]);

  const createReview = useCallback(async () => {
    if (!authToken) return;
    const name = String(reviewCustomerName || '').trim();
    const text = String(reviewText || '').trim();
    if (!name || !text) {
      setReviewError('Customer Name and Review Text are required.');
      return;
    }

    const maxChars = 400;
    const maxWords = 80;
    const words = text.split(/\s+/).filter(Boolean);
    if (text.length > maxChars || words.length > maxWords) {
      setReviewError(`Review Text is too long. Max ${maxChars} characters or ${maxWords} words.`);
      return;
    }

    try {
      setReviewLoading(true);
      setReviewError('');
      const res = await apiFetch('/api/admin/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          customerName: name,
          rating: Math.max(1, Math.min(5, Number(reviewRating || 5) || 5)),
          reviewText: text,
          imageData: reviewImageData ? String(reviewImageData) : null,
          isActive: Boolean(reviewActive)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReviewError(data?.error ? String(data.error) : 'Failed to create review');
        return;
      }
      setShowCreateReview(false);
      setReviewCustomerName('');
      setReviewRating(5);
      setReviewText('');
      setReviewImageData('');
      setReviewImageSize(null);
      setReviewActive(true);
      await loadAdminReviews();
    } catch (e: any) {
      setReviewError(e?.message ? String(e.message) : 'Failed to create review');
    } finally {
      setReviewLoading(false);
    }
  }, [authToken, loadAdminReviews, reviewActive, reviewCustomerName, reviewImageData, reviewRating, reviewText]);

  const updateReview = useCallback(async () => {
    if (!authToken) return;
    if (editReviewId == null) return;
    const name = String(reviewCustomerName || '').trim();
    const text = String(reviewText || '').trim();
    if (!name || !text) {
      setReviewError('Customer Name and Review Text are required.');
      return;
    }

    const maxChars = 400;
    const maxWords = 80;
    const words = text.split(/\s+/).filter(Boolean);
    if (text.length > maxChars || words.length > maxWords) {
      setReviewError(`Review Text is too long. Max ${maxChars} characters or ${maxWords} words.`);
      return;
    }

    try {
      setReviewLoading(true);
      setReviewError('');
      const res = await apiFetch(`/api/admin/reviews/${encodeURIComponent(String(editReviewId))}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          customerName: name,
          rating: Math.max(1, Math.min(5, Number(reviewRating || 5) || 5)),
          reviewText: text,
          imageData: reviewImageData ? String(reviewImageData) : null,
          isActive: Boolean(reviewActive)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReviewError(data?.error ? String(data.error) : 'Failed to update review');
        return;
      }
      setShowCreateReview(false);
      setReviewMode('create');
      setEditReviewId(null);
      setReviewCustomerName('');
      setReviewRating(5);
      setReviewText('');
      setReviewImageData('');
      setReviewImageSize(null);
      setReviewActive(true);
      await loadAdminReviews();
    } catch (e: any) {
      setReviewError(e?.message ? String(e.message) : 'Failed to update review');
    } finally {
      setReviewLoading(false);
    }
  }, [authToken, editReviewId, loadAdminReviews, reviewActive, reviewCustomerName, reviewImageData, reviewRating, reviewText]);

  const deleteReview = useCallback(async (id: number) => {
    if (!authToken) return;
    if (!window.confirm('Delete this review permanently?')) return;
    try {
      setReviewLoading(true);
      setReviewError('');
      const res = await apiFetch(`/api/admin/reviews/${encodeURIComponent(String(id))}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReviewError(data?.error ? String(data.error) : 'Failed to delete review');
        return;
      }
      await loadAdminReviews();
    } catch (e: any) {
      setReviewError(e?.message ? String(e.message) : 'Failed to delete review');
    } finally {
      setReviewLoading(false);
    }
  }, [authToken, loadAdminReviews]);

  const loadStreetLights = useCallback(async () => {
    if (!authToken) return;
    try {
      setStreetLightLoading(true);
      setStreetLightError('');
      const res = await apiFetch('/api/admin/street-lights', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStreetLightError(data?.error ? String(data.error) : 'Failed to load street lights');
        return;
      }
      const colsRaw = Array.isArray(data.columns) ? data.columns.map((c: any) => String(c)) : [];
      const hiddenCols = new Set([
        'id',
        'created_at',
        'createdat',
        'createdAt',
        'updated_at',
        'updatedat',
        'updatedAt'
      ].map(c => String(c).toLowerCase()));
      const cols = colsRaw.filter((c) => !hiddenCols.has(String(c).toLowerCase()));
      const rows = Array.isArray(data.rows) ? data.rows : [];
      setStreetLightsColumns(cols);
      setStreetLightsRows(rows);
    } catch (e: any) {
      setStreetLightError(e?.message ? String(e.message) : 'Failed to load street lights');
    } finally {
      setStreetLightLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (view !== 'street_lights') return;
    loadStreetLights();
  }, [view, loadStreetLights]);

  const openEditStreetLightRow = useCallback((row: Record<string, any>) => {
    setStreetLightError('');
    setStreetLightEditRow(row);
    const nextDraft: Record<string, string> = {};
    streetLightsColumns.forEach(col => {
      const v = row?.[col];
      nextDraft[col] = v == null ? '' : String(v);
    });
    if (!('small_qty_extra_charge' in nextDraft) || String(nextDraft.small_qty_extra_charge || '').trim() === '') {
      nextDraft.small_qty_extra_charge = '1200';
    }
    setStreetLightDraft(nextDraft);
    setShowEditStreetLight(true);
  }, [streetLightsColumns]);

  const saveStreetLightRow = useCallback(async () => {
    if (!authToken) return;
    if (!streetLightEditRow) return;
    const id = String((streetLightEditRow as any)?.id ?? '').trim();
    if (!id) {
      setStreetLightError('Missing street light id');
      return;
    }
    try {
      setStreetLightLoading(true);
      setStreetLightError('');
      const body: Record<string, any> = {};
      streetLightsColumns.forEach(col => {
        body[col] = streetLightDraft?.[col] ?? '';
      });
      body.small_qty_extra_charge = streetLightDraft?.small_qty_extra_charge ?? '1200';
      const res = await apiFetch(`/api/admin/street-lights/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStreetLightError(data?.error ? String(data.error) : 'Failed to update street light');
        return;
      }
      setShowEditStreetLight(false);
      setStreetLightEditRow(null);
      setStreetLightDraft({});
      await loadStreetLights();
    } catch (e: any) {
      setStreetLightError(e?.message ? String(e.message) : 'Failed to update street light');
    } finally {
      setStreetLightLoading(false);
    }
  }, [authToken, loadStreetLights, streetLightDraft, streetLightEditRow, streetLightsColumns]);

  const deleteStreetLightRow = useCallback(async (row: Record<string, any>) => {
    if (!authToken) return;
    const id = String((row as any)?.id ?? '').trim();
    if (!id) {
      setStreetLightError('Missing street light id');
      return;
    }
    if (!window.confirm('Delete this street light row?')) return;
    try {
      setStreetLightLoading(true);
      setStreetLightError('');
      const res = await apiFetch(`/api/admin/street-lights/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStreetLightError(data?.error ? String(data.error) : 'Failed to delete street light');
        return;
      }
      await loadStreetLights();
    } catch (e: any) {
      setStreetLightError(e?.message ? String(e.message) : 'Failed to delete street light');
    } finally {
      setStreetLightLoading(false);
    }
  }, [authToken, loadStreetLights]);

  useEffect(() => {
    if (view !== 'reviews') return;
    loadAdminReviews();
  }, [view, loadAdminReviews]);

  const [matSearch, setMatSearch] = useState('');
  const [matSystemFilter, setMatSystemFilter] = useState<string>('');
  const [matCategoryFilter, setMatCategoryFilter] = useState<string>('ALL');
  const [templateMaterialIds, setTemplateMaterialIds] = useState<string[]>([]);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [templateError, setTemplateError] = useState('');
  const [templateMaterialIdsBySystem, setTemplateMaterialIdsBySystem] = useState<Record<string, string[]>>({});

  const [materialsSubView, setMaterialsSubView] = useState<'materials' | 'pricing' | 'structures' | 'street_lights' | 'water_heaters' | 'misc_charges' | 'pdf_validity'>('materials');
  const [pricingMaterialName, setPricingMaterialName] = useState<string>('ALL');
  const [pricingMaterialDropdownOpen, setPricingMaterialDropdownOpen] = useState(false);
  const pricingMaterialDropdownRef = useRef<HTMLDivElement | null>(null);

  const [pdfValidityDays, setPdfValidityDays] = useState<number>(15);
  const [pdfValidityLoading, setPdfValidityLoading] = useState(false);
  const [pdfValidityError, setPdfValidityError] = useState('');

  useEffect(() => {
    if (view !== 'materials') return;
    if (materialsSubView !== 'pricing' && materialsSubView !== 'structures') return;
    if (structuresRows.length > 0) return;
    loadStructures();
  }, [view, materialsSubView, loadStructures, structuresRows.length]);

  useEffect(() => {
    if (view !== 'materials') return;
    if (materialsSubView !== 'street_lights') return;
    if (streetLightsRows.length > 0) return;
    loadStreetLights();
  }, [view, materialsSubView, loadStreetLights, streetLightsRows.length]);

  useEffect(() => {
    if (view !== 'materials') return;
    if (materialsSubView !== 'water_heaters') return;
    if (waterHeatersRows.length > 0) return;
    loadWaterHeaters();
  }, [view, materialsSubView, loadWaterHeaters, waterHeatersRows.length]);

  const [miscChargesRows, setMiscChargesRows] = useState<Record<string, any>[]>([]);
  const [miscChargesLoading, setMiscChargesLoading] = useState(false);
  const [miscChargesError, setMiscChargesError] = useState('');
  const [showEditMiscCharge, setShowEditMiscCharge] = useState(false);
  const [miscChargeEditRow, setMiscChargeEditRow] = useState<Record<string, any> | null>(null);
  const [miscChargePriceDraft, setMiscChargePriceDraft] = useState<number | ''>('');
  const [miscChargeSystemTypesDraft, setMiscChargeSystemTypesDraft] = useState<Array<'ON_GRID' | 'OFF_GRID' | 'HYBRID' | 'ATTA_CHAKKI'>>(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI']);

  const loadMiscCharges = useCallback(async () => {
    if (!authToken) return;
    try {
      setMiscChargesLoading(true);
      setMiscChargesError('');
      const res = await apiFetch('/api/admin/misc-charges', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMiscChargesError(data?.error ? String(data.error) : 'Failed to load miscellaneous charges');
        return;
      }
      const rows = Array.isArray(data?.rows) ? data.rows : [];
      setMiscChargesRows(rows);
    } catch (e: any) {
      setMiscChargesError(e?.message ? String(e.message) : 'Failed to load miscellaneous charges');
    } finally {
      setMiscChargesLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (view !== 'materials') return;
    if (materialsSubView !== 'misc_charges') return;
    loadMiscCharges();
  }, [view, materialsSubView, loadMiscCharges]);

  const openEditMiscChargeRow = useCallback((row: Record<string, any>) => {
    setMiscChargesError('');
    setMiscChargeEditRow(row);
    const currentPrice = (row as any)?.price;
    const p = currentPrice == null || currentPrice === '' ? null : Number(currentPrice);
    setMiscChargePriceDraft(p == null || Number.isNaN(p) ? '' : p);
    const raw = String((row as any)?.system_type ?? (row as any)?.systemType ?? 'ON_GRID,OFF_GRID,HYBRID,ATTA_CHAKKI');
    const parts = raw.split(',').map(s => String(s || '').trim().toUpperCase()).filter(Boolean);
    const allowed = new Set(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI']);
    const picked = parts.filter(p2 => allowed.has(p2)) as any;
    setMiscChargeSystemTypesDraft(picked.length > 0 ? picked : (['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI'] as any));
    setShowEditMiscCharge(true);
  }, []);

  const saveMiscCharge = useCallback(async () => {
    if (!authToken) return;
    const row = miscChargeEditRow;
    if (!row) return;
    try {
      setMiscChargesLoading(true);
      setMiscChargesError('');
      const id = String((row as any)?.id || '').trim();
      if (!id) {
        setMiscChargesError('Missing id');
        return;
      }
      const price = miscChargePriceDraft === '' ? null : Number(miscChargePriceDraft);
      if (price == null || Number.isNaN(price)) {
        setMiscChargesError('Invalid price');
        return;
      }

      const res = await apiFetch(`/api/admin/misc-charges/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          price,
          system_type: (miscChargeSystemTypesDraft && miscChargeSystemTypesDraft.length > 0 ? miscChargeSystemTypesDraft.join(',') : 'ON_GRID,OFF_GRID,HYBRID,ATTA_CHAKKI')
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMiscChargesError(data?.error ? String(data.error) : 'Failed to update miscellaneous charge');
        return;
      }

      await loadMiscCharges();
      setShowEditMiscCharge(false);
      setMiscChargeEditRow(null);
      toast('Miscellaneous charge updated', 'success');
    } catch (e: any) {
      setMiscChargesError(e?.message ? String(e.message) : 'Failed to update miscellaneous charge');
    } finally {
      setMiscChargesLoading(false);
    }
  }, [authToken, loadMiscCharges, miscChargeEditRow, miscChargePriceDraft, miscChargeSystemTypesDraft]);

  const loadPdfValidity = useCallback(async () => {
    if (!authToken) return;
    try {
      setPdfValidityLoading(true);
      setPdfValidityError('');
      const res = await apiFetch('/api/settings/quotation-validity', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPdfValidityError((data as any)?.error ? String((data as any).error) : 'Failed to load PDF validity');
        return;
      }
      const n = Number((data as any)?.validDays);
      if (Number.isFinite(n) && n > 0) setPdfValidityDays(n);
    } catch (e: any) {
      setPdfValidityError(e?.message ? String(e.message) : 'Failed to load PDF validity');
    } finally {
      setPdfValidityLoading(false);
    }
  }, [authToken]);

  const savePdfValidity = useCallback(async () => {
    if (!authToken) return;
    try {
      setPdfValidityLoading(true);
      setPdfValidityError('');
      const res = await apiFetch('/api/admin/settings/quotation-validity', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ validDays: pdfValidityDays })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPdfValidityError((data as any)?.error ? String((data as any).error) : 'Failed to save PDF validity');
        return;
      }
      const n = Number((data as any)?.validDays);
      if (Number.isFinite(n) && n > 0) setPdfValidityDays(n);
    } catch (e: any) {
      setPdfValidityError(e?.message ? String(e.message) : 'Failed to save PDF validity');
    } finally {
      setPdfValidityLoading(false);
    }
  }, [authToken, pdfValidityDays]);

  useEffect(() => {
    if (view !== 'materials') return;
    if (materialsSubView !== 'pdf_validity') return;
    loadPdfValidity();
  }, [view, materialsSubView, loadPdfValidity]);

  const openEditStructureRow = useCallback((row: Record<string, any>) => {
    const id = String((row as any)?.id ?? '').trim();
    if (!id) return;
    setSelectedStructureId(id);
    setStructureEditRow(row);
    const currentPrice = guessStructurePrice(row);
    setStructurePriceDraft(currentPrice == null || Number.isNaN(currentPrice) ? '' : Number(currentPrice));
    const raw = String((row as any)?.system_type ?? (row as any)?.systemType ?? 'ON_GRID,OFF_GRID,HYBRID,ATTA_CHAKKI');
    const parts = raw.split(',').map(s => String(s || '').trim().toUpperCase()).filter(Boolean);
    const allowed = new Set(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI']);
    const picked = parts.filter(p => allowed.has(p)) as any;
    setStructureSystemTypesDraft(picked.length > 0 ? picked : (['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI'] as any));
    setShowEditStructurePrice(true);
  }, [guessStructurePrice]);

  const deleteStructureRow = useCallback(async (row: Record<string, any>) => {
    if (!authToken) return;
    const id = String((row as any)?.id ?? '').trim();
    if (!id) return;
    if (!window.confirm('Delete this structure type?')) return;
    try {
      setStructuresLoading(true);
      setStructuresError('');
      const res = await apiFetch(`/api/admin/structures/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStructuresError(data?.error ? String(data.error) : 'Failed to delete structure type');
        return;
      }
      await loadStructures();
    } catch (e: any) {
      setStructuresError(e?.message ? String(e.message) : 'Failed to delete structure type');
    } finally {
      setStructuresLoading(false);
    }
  }, [authToken, loadStructures]);

  const [showEditPricing, setShowEditPricing] = useState(false);
  const [pricingEditGroupKey, setPricingEditGroupKey] = useState<string>('');
  const [pricingEditMaterialName, setPricingEditMaterialName] = useState<string>('');
  const [pricingEditOptionName, setPricingEditOptionName] = useState<string>('');
  const [pricingEditOptionIds, setPricingEditOptionIds] = useState<string[]>([]);
  const [pricingEditPriceDraft, setPricingEditPriceDraft] = useState<number | ''>('');
  const [pricingEditRateDraft, setPricingEditRateDraft] = useState<number | ''>('');
  const [pricingEditOriginalPrice, setPricingEditOriginalPrice] = useState<number | null>(null);
  const [pricingEditOriginalRate, setPricingEditOriginalRate] = useState<number | null>(null);

  const [showViewMat, setShowViewMat] = useState(false);
  const [showEditMat, setShowEditMat] = useState(false);
  const [selectedMat, setSelectedMat] = useState<{ id: string; name: string; category: string; price: number; gstPercent: number; isActive: boolean } | null>(null);
  const [editMatName, setEditMatName] = useState('');
  const [editMatCategory, setEditMatCategory] = useState('');
  const [editMatPrice, setEditMatPrice] = useState<number>(0);
  const [editMatGst, setEditMatGst] = useState<number>(0);
  const [editMatActive, setEditMatActive] = useState(true);

  const [plantTypes, setPlantTypes] = useState<{ id: string; code: string; name: string; isActive: boolean }[]>([]);
  const [plantLoading, setPlantLoading] = useState(false);
  const [plantError, setPlantError] = useState('');
  const [showCreatePlant, setShowCreatePlant] = useState(false);
  const [showEditPlant, setShowEditPlant] = useState(false);
  const [editPlantId, setEditPlantId] = useState('');
  const [plantCode, setPlantCode] = useState('');
  const [plantName, setPlantName] = useState('');
  const [plantActive, setPlantActive] = useState(true);

  const loadMaterials = async () => {
    setMatError('');
    if (!authToken) return;
    try {
      setMatLoading(true);
      const res = await apiFetch('/api/materials', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMatError(data?.error ? String(data.error) : 'Failed to load materials');
        return;
      }
      setMaterials((Array.isArray(data.materials) ? data.materials : []).map((m: any) => ({
        id: String(m.id),
        name: String(m.name),
        category: String(m.category),
        price: Number(m.price || 0),
        gstPercent: Number(m.gstPercent ?? m.gst ?? 0),
        isActive: Boolean(m.isActive)
      })));
      setMaterialOptions((Array.isArray(data.options) ? data.options : []).map((o: any) => ({
        id: String(o.id),
        materialId: String(o.materialId),
        name: String(o.name),
        price: o.price == null ? null : Number(o.price),
        ratePerWatt: o.ratePerWatt == null ? null : Number(o.ratePerWatt),
        isActive: Boolean(o.isActive)
      })));
    } catch {
      setMatError('Failed to load materials.');
    } finally {
      setMatLoading(false);
    }
  };

  const saveMaterialEdits = async () => {
    setMatError('');
    if (!authToken) return;
    if (!selectedMat?.id) return;

    try {
      setMatLoading(true);
      const res = await apiFetch(`/api/materials/${encodeURIComponent(selectedMat.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          name: selectedMat.name,
          category: selectedMat.category,
          gstPercent: Number(editMatGst || 0),
          isActive: Boolean(editMatActive)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMatError(data?.error ? String(data.error) : 'Failed to update material.');
        return;
      }

      setShowEditMat(false);
      setShowViewMat(false);
      setSelectedMat(null);
      await loadMaterials();
    } catch {
      setMatError('Failed to update material.');
    } finally {
      setMatLoading(false);
    }
  };


  const loadPlantTypes = async () => {
    setPlantError('');
    if (!authToken) return;
    try {
      setPlantLoading(true);
      const res = await apiFetch('/api/plant-types', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPlantError(data?.error ? String(data.error) : 'Failed to load plant types');
        return;
      }
      setPlantTypes((Array.isArray(data.plantTypes) ? data.plantTypes : []).map((p: any) => ({
        id: String(p.id),
        code: String(p.code),
        name: String(p.name),
        isActive: Boolean(p.isActive)
      })));
    } catch {
      setPlantError('Failed to load plant types.');
    } finally {
      setPlantLoading(false);
    }
  };

  const openEditPlantType = (pt: { id: string; code: string; name: string; isActive: boolean }) => {
    setEditPlantId(String(pt.id || ''));
    setPlantCode(String((pt as any)?.code || ''));
    setPlantName(String((pt as any)?.name || ''));
    setPlantActive(Boolean((pt as any)?.isActive));
    setShowEditPlant(true);
  };

  const createPlantType = async () => {
    setPlantError('');
    if (!authToken) return;
    try {
      setPlantLoading(true);
      const res = await apiFetch('/api/admin/plant-types', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ code: plantCode, name: plantName })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPlantError(data?.error ? String(data.error) : 'Failed to create plant type');
        return;
      }
      setShowCreatePlant(false);
      setPlantCode('');
      setPlantName('');
      await loadPlantTypes();
    } catch {
      setPlantError('Failed to create plant type.');
    } finally {
      setPlantLoading(false);
    }
  };

  const savePlantType = async () => {
    setPlantError('');
    if (!authToken || !editPlantId) return;
    try {
      setPlantLoading(true);
      const res = await apiFetch(`/api/admin/plant-types/${encodeURIComponent(editPlantId)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ code: plantCode, name: plantName, isActive: plantActive })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPlantError(data?.error ? String(data.error) : 'Failed to update plant type');
        return;
      }
      setShowEditPlant(false);
      setEditPlantId('');
      await loadPlantTypes();
    } catch {
      setPlantError('Failed to update plant type.');
    } finally {
      setPlantLoading(false);
    }
  };

  const openViewEmployee = (emp: Employee) => {
    setSelectedEmp(emp);
    setShowViewEmp(true);
  };

  const openEditEmployee = (emp: Employee) => {
    setSelectedEmp(emp);
    setEditEmpName(String((emp as any)?.name || ''));
    setEditEmpEmail('');
    setEditEmpRole(((emp as any)?.role ?? UserRole.AGENT) as UserRole);
    const empStates = Array.isArray((emp as any)?.states) ? (emp as any).states.map((x: any) => String(x || '')).filter(Boolean) : [];
    const empCities = Array.isArray((emp as any)?.cities) ? (emp as any).cities.map((x: any) => String(x || '')).filter(Boolean) : [];
    const legacyState = String((emp as any)?.state || '');
    const legacyCity = String((emp as any)?.city || '');
    setEditEmpStates(empStates.length ? empStates : (legacyState ? [legacyState] : []));
    setEditEmpCities(empCities.length ? empCities : (legacyCity ? [legacyCity] : []));
    setEditEmpState((empStates[0] || legacyState) || '');
    setEditEmpCity((empCities[0] || legacyCity) || '');
    setEditEmpTeamIds(Array.isArray((emp as any)?.teamIds) ? (emp as any).teamIds.map((x: any) => String(x || '')).filter(Boolean) : []);
    setEditEmpMobile(emp.mobile || '');
    setEditEmpStatus(((emp as any)?.status ?? 'ACTIVE') as 'ACTIVE' | 'INACTIVE');
    setEditEmpPassword('');
    setEditEmpPasswordConfirm('');
    setShowEditEmpPassword(false);
    setShowEditEmp(true);
  };

  const resetEmployeePassword = async () => {
    setEmpError('');
    if (!authToken) return;
    if (!selectedEmp) return;

    const password = String(editEmpPassword || '');
    const confirm = String(editEmpPasswordConfirm || '');

    if (!password) {
      setEmpError('Please enter a new password.');
      return;
    }
    if (password.length < 6) {
      setEmpError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setEmpError('Password and confirm password do not match.');
      return;
    }

    try {
      setEditEmpPasswordLoading(true);
      const res = await apiFetch(`/api/admin/users/${selectedEmp.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmpError(data?.error ? String(data.error) : 'Failed to reset password');
        return;
      }
      toast('Password reset successfully', 'success');
      setEditEmpPassword('');
      setEditEmpPasswordConfirm('');
      setShowEditEmpPassword(false);
      await loadEmployees();
    } catch {
      setEmpError('Failed to reset password.');
    } finally {
      setEditEmpPasswordLoading(false);
    }
  };

  const saveEmployeeEdits = async () => {
    setEmpError('');
    if (!authToken) return;
    if (!selectedEmp) return;
    const mobile10 = normalizeMobile10(editEmpMobile);
    if (mobile10.length !== 10) {
      setEmpError('Please enter a valid 10 digit mobile number.');
      return;
    }
    try {
      setEmpLoading(true);
      const res = await apiFetch(`/api/admin/users/${selectedEmp.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          name: editEmpName,
          email: editEmpEmail || undefined,
          states: editEmpStates,
          cities: editEmpCities,
          teamIds: editEmpTeamIds,
          city: editEmpCities[0] || editEmpCity,
          state: editEmpStates[0] || editEmpState,
          mobile: mobile10,
          status: editEmpStatus,
          password: editEmpPassword || undefined
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmpError(data?.error ? String(data.error) : 'Failed to update user');
        return;
      }
      setShowEditEmp(false);
      setSelectedEmp(null);
      await loadEmployees();
      await loadTeams();
    } catch {
      setEmpError('Failed to update user.');
    } finally {
      setEmpLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'materials') {
      loadMaterials();
      loadPlantTypes();
    }
    if (view === 'plant_types') {
      loadPlantTypes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (view !== 'workflow') return;
    if (workflowProjectId) return;
    const first = projects[0]?.id || '';
    if (first) setWorkflowProjectId(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, view]);

  useEffect(() => {
    const run = async () => {
      setTemplateError('');
      if (view !== 'materials') return;
      if (!authToken) return;

      const code = String(matSystemFilter || '').trim().toUpperCase();
      if (!code || code === 'ALL') {
        setTemplateMaterialIds([]);
        setTemplateError('');
        return;
      }

      try {
        setTemplateLoading(true);
        const res = await apiFetch(`/api/quotation-templates/${encodeURIComponent(code)}`, {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${authToken}` }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const errorMsg = data?.error ? String(data.error) : 'Failed to load template.';
          setTemplateError(errorMsg);
          setTemplateMaterialIds([]);
          return;
        }
        const items = Array.isArray(data?.items) ? data.items : [];
        setTemplateMaterialIds(items.map((x: any) => String(x.materialId)).filter(Boolean));
      } catch {
        setTemplateError('Failed to load template.');
        setTemplateMaterialIds([]);
      } finally {
        setTemplateLoading(false);
      }
    };

    run();
  }, [authToken, matSystemFilter, view]);

  useEffect(() => {
    const run = async () => {
      if (view !== 'materials') return;
      if (!authToken) return;
      const types = (plantTypes.length > 0 ? plantTypes : [
        { id: 'ON_GRID', code: 'ON_GRID', name: 'On-Grid', isActive: true },
        { id: 'OFF_GRID', code: 'OFF_GRID', name: 'Off-Grid', isActive: true },
        { id: 'HYBRID', code: 'HYBRID', name: 'Hybrid', isActive: true },
        { id: 'ATTA_CHAKKI', code: 'ATTA_CHAKKI', name: 'Aata Chakki', isActive: true }
      ]).filter(p => p.isActive);

      const codes = types.map(t => String(t.code || '').trim().toUpperCase()).filter(Boolean);
      if (codes.length === 0) return;

      const next: Record<string, string[]> = {};
      await Promise.all(
        codes.map(async (code) => {
          try {
            const res = await apiFetch(`/api/quotation-templates/${encodeURIComponent(code)}`, {
              cache: 'no-store',
              headers: { Authorization: `Bearer ${authToken}` }
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              next[code] = [];
              return;
            }
            const items = Array.isArray(data?.items) ? data.items : [];
            next[code] = items.map((x: any) => String(x.materialId)).filter(Boolean);
          } catch {
            next[code] = [];
          }
        })
      );

      setTemplateMaterialIdsBySystem(next);
    };

    run();
  }, [authToken, plantTypes, view]);

  const openViewMaterial = (m: { id: string; name: string; category: string; price: number; gstPercent: number; isActive: boolean }) => {
    setSelectedMat(m);
    setShowViewMat(true);
  };

  const openEditMaterial = (m: { id: string; name: string; category: string; price: number; gstPercent: number; isActive: boolean }) => {
    setSelectedMat(m);
    setEditMatName(m.name);
    setEditMatCategory(m.category);
    setEditMatPrice(Number(m.price || 0));
    setEditMatGst(Number(m.gstPercent || 0));
    setEditMatActive(Boolean(m.isActive));
    setShowEditMat(true);
  };

  const loadEmployees = async () => {
    setEmpError('');
    if (!authToken) return;
    try {
      setEmpLoading(true);
      const res = await apiFetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmpError(data?.error ? String(data.error) : 'Failed to load users');
        return;
      }
      const users = Array.isArray(data.users) ? data.users : [];
      setEmployees(users.map((u: any) => ({
        id: String(u.id),
        name: String(u.name),
        role: u.role as UserRole,
        city: String(u.city || ''),
        state: u.state ? String(u.state) : undefined,
        cities: Array.isArray(u.cities) ? u.cities.map((x: any) => String(x || '')).filter(Boolean) : undefined,
        states: Array.isArray(u.states) ? u.states.map((x: any) => String(x || '')).filter(Boolean) : undefined,
        teamIds: Array.isArray(u.teamIds) ? u.teamIds.map((x: any) => String(x || '')).filter(Boolean) : undefined,
        agentCategories: Array.isArray(u.agentCategories) ? u.agentCategories.map((x: any) => String(x || '')).filter(Boolean) : undefined,
        mobile: u.mobile ? String(u.mobile) : undefined,
        status: (u.status || 'ACTIVE') as any,
        category: u.agentCategory ? String(u.agentCategory) : undefined
      })));
    } catch {
      setEmpError('Failed to load users.');
    } finally {
      setEmpLoading(false);
    }
  };

  const loadLocations = async () => {
    setLocError('');
    if (!authToken) return;
    try {
      setLocLoading(true);
      const res = await apiFetch('/api/admin/locations', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLocError(data?.error ? String(data.error) : 'Failed to load locations');
        return;
      }
      const list = Array.isArray(data.locations) ? data.locations : [];
      setLocations(list.map((l: any) => ({
        id: String(l.id),
        state: String(l.state || ''),
        city: String(l.city || ''),
        teamId: l.teamId == null ? null : String(l.teamId),
        teamName: l.teamName == null ? null : String(l.teamName),
        isActive: Boolean(l.isActive)
      })));
    } catch {
      setLocError('Failed to load locations.');
    } finally {
      setLocLoading(false);
    }
  };

  const createLocation = async () => {
    setLocError('');
    if (!authToken) return;
    if (!locState || !locCity) {
      setLocError('State and City are required.');
      return;
    }
    try {
      setLocLoading(true);
      const res = await apiFetch('/api/admin/locations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ state: locState, city: locCity, teamName: locTeamName || undefined })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLocError(data?.error ? String(data.error) : 'Failed to create location');
        return;
      }
      setShowAddLocation(false);
      setLocState('');
      setLocCity('');
      setLocTeamName('');
      await loadLocations();
    } catch {
      setLocError('Failed to create location.');
    } finally {
      setLocLoading(false);
    }
  };

  const disableLocation = async (id: string) => {
    setLocError('');
    if (!authToken) return;
    try {
      setLocLoading(true);
      const res = await apiFetch(`/api/admin/locations/${id}/disable`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLocError(data?.error ? String(data.error) : 'Failed to disable location');
        return;
      }
      await loadLocations();
    } catch {
      setLocError('Failed to disable location.');
    } finally {
      setLocLoading(false);
    }
  };

  const deleteLocation = async (id: string) => {
    setLocError('');
    if (!authToken) return;
    if (!window.confirm('Delete this city/state permanently? This cannot be undone.')) return;
    try {
      setLocLoading(true);
      const res = await apiFetch(`/api/admin/locations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLocError(data?.error ? String(data.error) : 'Failed to delete location');
        return;
      }
      await loadLocations();
    } catch {
      setLocError('Failed to delete location.');
    } finally {
      setLocLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'employees') {
      loadEmployees();
      loadTeams();
      loadLocations();
    }
  }, [view]);

  useEffect(() => {
    if (view === 'workflow') {
      loadEmployees();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const loadTeams = async () => {
    setTeamError('');
    if (!authToken) return;
    try {
      setTeamLoading(true);
      const res = await apiFetch('/api/admin/teams', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTeamError(data?.error ? String(data.error) : 'Failed to load teams');
        return;
      }
      const t = Array.isArray(data.teams) ? data.teams : [];
      const m = Array.isArray(data.members) ? data.members : [];
      setTeams(t.map((x: any) => ({
        id: String(x.id),
        name: String(x.name),
        city: String(x.city),
        state: x.state ? String(x.state) : undefined,
        isActive: Boolean(x.isActive ?? true),
        createdAt: x.createdAt ? String(x.createdAt) : undefined
      })));
      setTeamMembers(m.map((x: any) => ({
        teamId: String(x.teamId),
        userId: String(x.userId),
        name: String(x.name),
        role: x.role as UserRole,
        agentCategory: x.agentCategory ? String(x.agentCategory) : undefined,
        city: x.city ? String(x.city) : undefined,
        status: x.status ? String(x.status) : undefined
      })));
    } catch {
      setTeamError('Failed to load teams.');
    } finally {
      setTeamLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'mapping') {
      loadEmployees();
      loadTeams();
      loadLocations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (view === 'overview') {
      loadTeams();
      loadLocations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const activeLocations = useMemo(() => locations.filter(l => l.isActive), [locations]);
  const availableStates = useMemo(() => {
    const unique = Array.from(new Set(activeLocations.map(l => l.state).filter(Boolean)));
    return unique.sort();
  }, [activeLocations]);

  const availableCitiesForAssignTeamMulti = useMemo(() => {
    const selectedStates = (assignTeamStates || []).filter(Boolean);
    if (!selectedStates.length) return [];
    const list = activeLocations.filter(l => selectedStates.includes(l.state)).map(l => l.city);
    return Array.from(new Set(list)).sort();
  }, [activeLocations, assignTeamStates]);
  const availableCitiesForNew = useMemo(() => {
    const selectedStates = (newEmpStates.length ? newEmpStates : (newEmpState ? [newEmpState] : [])).filter(Boolean);
    if (!selectedStates.length) return [];
    const list = activeLocations.filter(l => selectedStates.includes(l.state)).map(l => l.city);
    return Array.from(new Set(list)).sort();
  }, [activeLocations, newEmpStates, newEmpState]);

  const availableCitiesForEditMulti = useMemo(() => {
    const selectedStates = (editEmpStates.length ? editEmpStates : (editEmpState ? [editEmpState] : [])).filter(Boolean);
    if (!selectedStates.length) return [];
    const list = activeLocations.filter(l => selectedStates.includes(l.state)).map(l => l.city);
    return Array.from(new Set(list)).sort();
  }, [activeLocations, editEmpStates, editEmpState]);

  const visibleMaterials = useMemo(() => {
    return (materials || []).filter(m => (matSystemFilter === 'ALL' ? true : templateMaterialIds.includes(m.id)));
  }, [materials, matSystemFilter, templateMaterialIds]);

  const pricingAllowedMaterialIds = useMemo(() => {
    const codes = Object.keys(templateMaterialIdsBySystem || {});
    const ids: string[] = [];
    codes.forEach(c => {
      const list = templateMaterialIdsBySystem[c];
      if (Array.isArray(list)) ids.push(...list);
    });
    return Array.from(new Set(ids));
  }, [templateMaterialIdsBySystem]);

  const systemsForMaterialId = useMemo(() => {
    const m = new Map<string, string[]>();
    Object.entries(templateMaterialIdsBySystem || {}).forEach(([code, ids]) => {
      const list = Array.isArray(ids) ? (ids as string[]) : [];
      list.forEach(id => {
        const prev = m.get(id) || [];
        if (!prev.includes(code)) m.set(id, [...prev, code]);
      });
    });
    return m;
  }, [templateMaterialIdsBySystem]);

  const pricingMaterials = useMemo(() => {
    return (materials || [])
      .filter(m => (pricingAllowedMaterialIds.length > 0 ? pricingAllowedMaterialIds.includes(m.id) : true))
      .slice()
      .sort((a, b) => `${a.category} ${a.name}`.localeCompare(`${b.category} ${b.name}`));
  }, [materials, pricingAllowedMaterialIds]);

  const pricingMaterialNames = useMemo(() => {
    const names = pricingMaterials
      .map(m => String(m.name || '').trim())
      .filter((x): x is string => Boolean(x));
    return Array.from(new Set(names)).sort((a, b) => String(a).localeCompare(String(b)));
  }, [pricingMaterials]);

  useEffect(() => {
    if (!pricingMaterialDropdownOpen) return;
    const onDocDown = (ev: MouseEvent) => {
      const el = pricingMaterialDropdownRef.current;
      if (!el) return;
      if (el.contains(ev.target as any)) return;
      setPricingMaterialDropdownOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [pricingMaterialDropdownOpen]);

  const pricingOptionRows = useMemo(() => {
    const formatSystems = (codes: string[]) => {
      return (codes || [])
        .slice()
        .sort((a, b) => a.localeCompare(b))
        .map(c => String(c).replaceAll('_', ' ').toLowerCase())
        .map(s => s.replace(/\b\w/g, (ch) => ch.toUpperCase()))
        .join(', ');
    };

    type MaterialRow = { id: string; name: string; category: string; price: number; gstPercent: number; isActive: boolean };
    const byMaterialId = new Map<string, MaterialRow>(
      pricingMaterials.map(m => [m.id, m] as [string, MaterialRow])
    );

    const grouped = new Map<
      string,
      {
        key: string;
        materialName: string;
        optionName: string;
        price: number | null;
        ratePerWatt: number | null;
        representativeMaterialId: string;
        representativeOptionId: string;
        optionIds: string[];
        systemTypes: string[];
      }
    >();

    (materialOptions || []).forEach(o => {
      const m = byMaterialId.get(o.materialId);
      if (!m) return;

      const matName = String(m.name || '').trim();
      if (pricingMaterialName && pricingMaterialName !== 'ALL' && matName !== pricingMaterialName) return;

      const optionName = String(o.name || '').trim();
      const price = o.price == null ? null : Number(o.price);
      const ratePerWatt = o.ratePerWatt == null ? null : Number(o.ratePerWatt);
      const codes = systemsForMaterialId.get(m.id) || [];

      // Merge system types when same option + price + rate/W appears for the same material name.
      const key = `${matName}__${optionName}__${price == null ? 'null' : price}__${ratePerWatt == null ? 'null' : ratePerWatt}`;
      const existing = grouped.get(key);
      if (!existing) {
        grouped.set(key, {
          key,
          materialName: matName || m.id,
          optionName,
          price,
          ratePerWatt,
          representativeMaterialId: m.id,
          representativeOptionId: String(o.id),
          optionIds: [String(o.id)],
          systemTypes: codes.slice()
        });
      } else {
        const oid = String(o.id);
        if (!existing.optionIds.includes(oid)) existing.optionIds.push(oid);
        codes.forEach(c => {
          if (!existing.systemTypes.includes(c)) existing.systemTypes.push(c);
        });
      }
    });

    // Important: if a material has NO options, it will not appear in this list.
    // This prevents system types being shown for materials like Atta Chakki when no options exist.

    const rows = Array.from(grouped.values()).map(r => ({
      key: r.key,
      materialId: r.representativeMaterialId,
      materialName: r.materialName,
      optionId: r.representativeOptionId,
      optionName: r.optionName,
      price: r.price,
      ratePerWatt: r.ratePerWatt,
      systemText: formatSystems(r.systemTypes),
      optionIds: r.optionIds.slice()
    }));

    return rows.sort((a, b) => {
      const c = a.materialName.localeCompare(b.materialName);
      if (c !== 0) return c;
      return a.optionName.localeCompare(b.optionName);
    });
  }, [materialOptions, pricingMaterials, pricingMaterialName, systemsForMaterialId]);

  const openEditPricingGroup = (row: { key: string; materialName: string; optionName: string; price: number | null; ratePerWatt: number | null; optionIds: string[] }) => {
    setPricingEditGroupKey(row.key);
    setPricingEditMaterialName(row.materialName);
    setPricingEditOptionName(row.optionName);
    setPricingEditOptionIds(Array.isArray(row.optionIds) ? row.optionIds.slice() : []);
    setPricingEditOriginalPrice(row.price == null ? null : Number(row.price));
    setPricingEditOriginalRate(row.ratePerWatt == null ? null : Number(row.ratePerWatt));
    setPricingEditPriceDraft(row.price == null ? '' : Number(row.price));
    setPricingEditRateDraft(row.ratePerWatt == null ? '' : Number(row.ratePerWatt));
    setShowEditPricing(true);
  };

  const savePricingEdits = async () => {
    setMatError('');
    if (!authToken) return;
    if (!pricingEditGroupKey) return;
    if (pricingEditOptionIds.length === 0) return;

    const nextPrice = pricingEditPriceDraft === '' ? null : Number(pricingEditPriceDraft);
    const nextRate = pricingEditRateDraft === '' ? null : Number(pricingEditRateDraft);

    try {
      setMatLoading(true);
      await Promise.all(
        pricingEditOptionIds.map(async (id) => {
          const existing = materialOptions.find(o => String(o.id) === String(id));
          const name = existing ? String(existing.name || '') : pricingEditOptionName;
          const isActive = existing ? Boolean(existing.isActive) : true;

          const res = await apiFetch(`/api/material-options/${encodeURIComponent(String(id))}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`
            },
            body: JSON.stringify({
              name,
              price: nextPrice,
              ratePerWatt: nextRate,
              isActive
            })
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data?.error ? String(data.error) : 'Failed to update option.');
          }
        })
      );

      setShowEditPricing(false);
      setPricingEditGroupKey('');
      setPricingEditOptionIds([]);
      await loadMaterials();
    } catch (e: any) {
      setMatError(e?.message ? String(e.message) : 'Failed to update option.');
    } finally {
      setMatLoading(false);
    }
  };

  const availableTeamsForNew = useMemo(() => {
    // One city can have multiple teams: derive from teams table (not from locations.teamName which is single)
    const selectedCities = (newEmpCities.length ? newEmpCities : (newEmpCity ? [newEmpCity] : [])).filter(Boolean);
    const selectedStates = (newEmpStates.length ? newEmpStates : (newEmpState ? [newEmpState] : [])).filter(Boolean);
    return (teams || [])
      .filter(t => t.isActive)
      .filter(t => !selectedCities.length || selectedCities.includes(String(t.city || '')))
      .filter(t => !selectedStates.length || !t.state || selectedStates.includes(String(t.state || '')))
      .map(t => ({ id: t.id, name: t.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [teams, newEmpCities, newEmpCity, newEmpStates, newEmpState]);

  const availableTeamsForEdit = useMemo(() => {
    const selectedCities = (editEmpCities.length ? editEmpCities : (editEmpCity ? [editEmpCity] : [])).filter(Boolean);
    const selectedStates = (editEmpStates.length ? editEmpStates : (editEmpState ? [editEmpState] : [])).filter(Boolean);
    return (teams || [])
      .filter(t => t.isActive)
      .filter(t => !selectedCities.length || selectedCities.includes(String(t.city || '')))
      .filter(t => !selectedStates.length || !t.state || selectedStates.includes(String(t.state || '')))
      .map(t => ({ id: t.id, name: t.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [teams, editEmpCities, editEmpCity, editEmpStates, editEmpState]);

  const filteredLocations = useMemo(() => {
    const q = String(locSearch || '').trim().toLowerCase();
    if (!q) return locations;
    return locations.filter(l => {
      const teamLabel =
        (l.teamName ? String(l.teamName) : '') ||
        teams
          .filter(t => t.isActive)
          .filter(t => String(t.city || '') === String(l.city || ''))
          .filter(t => !t.state || String(t.state || '') === String(l.state || ''))
          .map(t => t.name)
          .join(', ');

      const hay = `${l.state || ''} ${l.city || ''} ${teamLabel || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [locSearch, locations, teams]);
  const availableCitiesForEdit = useMemo(() => {
    const list = activeLocations.filter(l => l.state === editEmpState).map(l => l.city);
    return Array.from(new Set(list)).sort();
  }, [activeLocations, editEmpState]);

  const openEditLocation = (l: { id: string; state: string; city: string; teamName?: string | null; isActive: boolean }) => {
    setSelectedLocation({ id: l.id, state: l.state, city: l.city, teamName: l.teamName ?? null, isActive: l.isActive });
    setEditLocState(l.state);
    setEditLocCity(l.city);
    setEditLocTeamName(l.teamName ?? '');
    setEditLocActive(l.isActive);
    setShowEditLocation(true);
  };

  const openAssignTeamEmployeesModal = async () => {
    setAssignTeamError('');
    setShowAssignTeamForm(false);
    setAssignTeamEmp(null);
    setShowAssignTeamEmpView(false);
    setAssignTeamEmpView(null);
    setShowAssignTeamEmployees(true);
    if (view !== 'employees') {
      await loadEmployees();
      await loadTeams();
      await loadLocations();
    }
  };

  const openAssignTeamViewForEmployee = (emp: Employee) => {
    setAssignTeamEmpView(emp);
    setShowAssignTeamEmpView(true);
  };

  const openAssignTeamFormForEmployee = (emp: Employee) => {
    setAssignTeamError('');
    setAssignTeamEmp(emp);
    const role = (((emp as any)?.role ?? UserRole.AGENT) as UserRole);
    setAssignTeamRole(role);
    const empStates = Array.isArray((emp as any)?.states) ? (emp as any).states.map((x: any) => String(x || '')).filter(Boolean) : [];
    const empCities = Array.isArray((emp as any)?.cities) ? (emp as any).cities.map((x: any) => String(x || '')).filter(Boolean) : [];
    const legacyState = String((emp as any)?.state || '');
    const legacyCity = String((emp as any)?.city || '');
    const nextStates = empStates.length ? empStates : (legacyState ? [legacyState] : []);
    const nextCities = empCities.length ? empCities : (legacyCity ? [legacyCity] : []);
    setAssignTeamStates(nextStates);
    setAssignTeamCities(nextCities);
    const empCats = Array.isArray((emp as any)?.agentCategories)
      ? (emp as any).agentCategories.map((x: any) => String(x || '')).filter(Boolean)
      : [];
    const legacyCat = String((emp as any)?.category || '');
    const nextCat = (empCats[0] || legacyCat) || 'Agent-1';
    setAssignTeamCategory(nextCat);
    setAssignTeamTeamIds(Array.isArray((emp as any)?.teamIds) ? (emp as any).teamIds.map((x: any) => String(x || '')).filter(Boolean) : []);
    setShowAssignTeamForm(true);
  };

  const saveAssignedTeam = async () => {
    setAssignTeamError('');
    if (!authToken) return;
    if (!assignTeamEmp) return;

    if (!assignTeamStates.length || !assignTeamCities.length) {
      setAssignTeamError('Please select state and city.');
      return;
    }

    if (!assignTeamRole) {
      setAssignTeamError('Please select role.');
      return;
    }

    if (assignTeamRole === UserRole.AGENT && !assignTeamCategory) {
      setAssignTeamError('Please select agent category.');
      return;
    }

    if (!assignTeamTeamIds.length) {
      setAssignTeamError('Please select at least one team.');
      return;
    }

    try {
      setAssignTeamSaving(true);
      const res = await apiFetch(`/api/admin/users/${assignTeamEmp.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          role: assignTeamRole,
          agentCategory: assignTeamRole === UserRole.AGENT ? assignTeamCategory : undefined,
          agentCategories: assignTeamRole === UserRole.AGENT ? [assignTeamCategory] : undefined,
          states: assignTeamStates,
          cities: assignTeamCities,
          state: assignTeamStates[0] || '',
          city: assignTeamCities[0] || '',
          teamIds: assignTeamTeamIds
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAssignTeamError(data?.error ? String(data.error) : 'Failed to assign team');
        return;
      }
      toast('Team assigned successfully', 'success');
      setShowAssignTeamForm(false);
      setAssignTeamEmp(null);
      await loadEmployees();
      await loadTeams();
    } catch {
      setAssignTeamError('Failed to assign team.');
    } finally {
      setAssignTeamSaving(false);
    }
  };

  const saveLocationEdits = async () => {
    setLocError('');
    if (!authToken) return;
    if (!selectedLocation?.id) return;
    if (!editLocState || !editLocCity) {
      setLocError('State and City are required.');
      return;
    }
    try {
      setLocLoading(true);
      const res = await apiFetch(`/api/admin/locations/${encodeURIComponent(selectedLocation.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ state: editLocState, city: editLocCity, teamName: editLocTeamName || undefined, isActive: Boolean(editLocActive) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLocError(data?.error ? String(data.error) : 'Failed to update location');
        return;
      }
      setShowEditLocation(false);
      setSelectedLocation(null);
      setEditLocTeamName('');
      await loadLocations();
    } catch {
      setLocError('Failed to update location.');
    } finally {
      setLocLoading(false);
    }
  };

  const createTeam = async () => {
    setTeamError('');
    if (!authToken) return;
    if (!teamName || !teamCity || !teamState) {
      setTeamError('Team name, city, and state are required.');
      return;
    }
    try {
      setTeamLoading(true);
      const res = await apiFetch('/api/admin/teams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ name: teamName, city: teamCity, state: teamState })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTeamError(data?.error ? String(data.error) : 'Failed to create team');
        return;
      }
      setShowCreateTeam(false);
      setTeamName('');
      setTeamCity('');
      setTeamState('');
      await loadTeams();
    } catch {
      setTeamError('Failed to create team.');
    } finally {
      setTeamLoading(false);
    }
  };

  const openEditMembers = (teamId: string, teamNameLabel: string) => {
    const current = teamMembers.filter(m => m.teamId === teamId).map(m => m.userId);
    const draft: Record<string, boolean> = {};
    employees.filter(e => e.role === UserRole.AGENT).forEach(e => {
      draft[e.id] = current.includes(e.id);
    });
    setTeamMemberDraft(draft);
    setShowEditTeamMembers({ open: true, teamId, teamName: teamNameLabel });
  };

  const saveTeamMembers = async () => {
    setTeamError('');
    if (!authToken) return;
    if (!showEditTeamMembers.teamId) return;
    try {
      setTeamLoading(true);
      const userIds = Object.entries(teamMemberDraft).filter(([, v]) => v).map(([k]) => k);
      const res = await apiFetch(`/api/admin/teams/${showEditTeamMembers.teamId}/members`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ userIds })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTeamError(data?.error ? String(data.error) : 'Failed to save team members');
        return;
      }
      setShowEditTeamMembers({ open: false, teamId: '', teamName: '' });
      await loadTeams();
    } catch {
      setTeamError('Failed to save team members.');
    } finally {
      setTeamLoading(false);
    }
  };

  const activeAgents = useMemo(() => {
    return employees
      .filter(e => e.role === UserRole.AGENT && e.status === 'ACTIVE')
      .map(e => e.category)
      .filter(Boolean) as string[];
  }, [employees]);

  const assigneeOptions = useMemo(() => {
    const base = ['Agent-1', 'Agent-2', 'Agent-3', 'Agent-4', 'Agent-5', 'Agent-6', 'Accounts', 'Sales', 'Calling-Team'];
    return Array.from(new Set([...(activeAgents || []), ...base]));
  }, [activeAgents]);

  const openAssignModal = () => {
    setAssignSaveError('');
    const first = projects[0]?.id || '';
    const pid = assignProjectId || first;
    setAssignProjectId(pid);
    const p = projects.find(pr => pr.id === pid);
    setAssignmentsDraft({ ...(p?.stepAssignments || {}) });
    setBypassApprovedDraft(Boolean(p?.payments?.bypassApproved));
    setShowAssignTasks(true);
  };

  const openProjectTeamAssign = () => {
    setProjectTeamAssignError('');
    const first = projects[0]?.id || '';
    const pid = projectTeamAssignProjectId || first;
    setProjectTeamAssignProjectId(pid);
    const p = projects.find(pr => pr.id === pid);
    setProjectTeamIdDraft(String((p as any)?.teamId || ''));
    setProjectRoleDraft({ ...((p as any)?.roleAssignments || {}) });
    setShowProjectTeamAssign(true);
  };

  const saveProjectTeamAssign = async () => {
    setProjectTeamAssignError('');
    if (!onUpdateProject) {
      setProjectTeamAssignError('Project update handler is not available.');
      return;
    }
    const p = projects.find(pr => pr.id === projectTeamAssignProjectId);
    if (!p) {
      setProjectTeamAssignError('Please select a project.');
      return;
    }
    if (!projectTeamIdDraft) {
      setProjectTeamAssignError('Please select a team.');
      return;
    }

    try {
      setProjectTeamAssignSaving(true);
      await onUpdateProject({
        ...p,
        teamId: projectTeamIdDraft,
        roleAssignments: { ...(p.roleAssignments || {}), ...(projectRoleDraft || {}) }
      });
      setShowProjectTeamAssign(false);
      toast('Project assignment saved.', 'success');
    } catch {
      setProjectTeamAssignError('Failed to save project assignment.');
      toast('Failed to save project assignment.', 'error');
    } finally {
      setProjectTeamAssignSaving(false);
    }
  };

  const saveAssignments = async () => {
    setAssignSaveError('');
    if (!onUpdateProject) {
      setAssignSaveError('Project update handler is not available.');
      return;
    }
    const p = projects.find(pr => pr.id === assignProjectId);
    if (!p) {
      setAssignSaveError('Please select a project.');
      return;
    }
    try {
      setAssignSaving(true);
      await onUpdateProject({
        ...p,
        stepAssignments: { ...(p.stepAssignments || {}), ...(assignmentsDraft || {}) }
        ,
        payments: {
          ...(p.payments as any),
          bypassApproved: bypassApprovedDraft
        }
      });
      setShowAssignTasks(false);
      toast('Task assignments saved.', 'success');
    } catch {
      setAssignSaveError('Failed to save assignments.');
      toast('Failed to save task assignments.', 'error');
    } finally {
      setAssignSaving(false);
    }
  };

  const createEmployee = async () => {
    setEmpError('');
    if (!authToken) {
      setEmpError('Missing auth token. Please login again.');
      return;
    }
    const mobile10 = normalizeMobile10(newEmpMobile);
    if (mobile10.length !== 10) {
      setEmpError('Please enter a valid 10 digit mobile number.');
      return;
    }

    const createState = String((newEmpStates[0] || newEmpState) || '').trim();
    const createCity = String((newEmpCities[0] || newEmpCity) || '').trim();
    if (!createState || !createCity) {
      setEmpError('Please select State and City.');
      return;
    }

    const createTeamId = String((newEmpTeamIds[0] || newEmpTeamId) || '').trim();
    if (!createTeamId) {
      setEmpError('Please select a Team.');
      return;
    }

    const forcedRole = UserRole.AGENT;
    try {
      setEmpLoading(true);
      const res = await apiFetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          name: newEmpName,
          email: newEmpEmail,
          password: newEmpPassword,
          role: forcedRole,
          states: newEmpStates,
          cities: newEmpCities,
          teamIds: newEmpTeamIds.length ? newEmpTeamIds : (newEmpTeamId ? [newEmpTeamId] : []),
          city: createCity,
          state: createState,
          mobile: mobile10,
          teamId: createTeamId
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmpError(data?.error ? String(data.error) : 'Failed to create user');
        return;
      }
      setShowCreateEmp(false);
      setNewEmpName('');
      setNewEmpEmail('');
      setNewEmpPassword('');
      setShowNewEmpPassword(false);
      setNewEmpRole(UserRole.AGENT);
      setNewEmpCategory('Agent-1');
      setNewEmpCategories(['Agent-1']);
      setNewEmpCity('');
      setNewEmpState('');
      setNewEmpCities([]);
      setNewEmpStates([]);
      setNewEmpMobile('');
      setNewEmpTeamId('');
      setNewEmpTeamIds([]);
      await loadEmployees();
    } catch {
      setEmpError('Failed to create user.');
    } finally {
      setEmpLoading(false);
    }
  };

  const disableEmployee = async (id: string) => {
    setEmpError('');
    if (!authToken) return;
    try {
      setEmpLoading(true);
      const res = await apiFetch(`/api/admin/users/${id}/disable`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmpError(data?.error ? String(data.error) : 'Failed to disable user');
        return;
      }
      await loadEmployees();
    } catch {
      setEmpError('Failed to disable user.');
    } finally {
      setEmpLoading(false);
    }
  };

  const deleteEmployee = async (id: string) => {
    setEmpError('');
    if (!authToken) return;
    if (!window.confirm('Delete this user permanently? This cannot be undone.')) return;
    try {
      setEmpLoading(true);
      const res = await apiFetch(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmpError(data?.error ? String(data.error) : 'Failed to delete user');
        return;
      }
      await loadEmployees();
      await loadTeams();
    } catch {
      setEmpError('Failed to delete user.');
    } finally {
      setEmpLoading(false);
    }
  };

  const projectStatusStats = useMemo(() => {
    const getStatus = (p: Project): ProjectReportStatus => {
      const total = p.steps.length;
      const yesCount = p.steps.filter(s => s.status === StepStatus.YES).length;
      if (total > 0 && yesCount === total) return 'COMPLETED';
      if (yesCount === 0) return 'PENDING';
      return 'ONGOING';
    };

    const filtered = projects.filter(p => {
      const teamOk = overviewTeamId === 'ALL' ? true : String((p as any).teamId || '') === overviewTeamId;
      const stateOk = overviewState === 'ALL' ? true : String(p.state || '') === overviewState;
      return teamOk && stateOk;
    });

    const pending = filtered.filter(p => getStatus(p) === 'PENDING').length;
    const ongoing = filtered.filter(p => getStatus(p) === 'ONGOING').length;
    const completed = filtered.filter(p => getStatus(p) === 'COMPLETED').length;

    return { total: filtered.length, pending, ongoing, completed };
  }, [overviewState, overviewTeamId, projects]);

  const stats = [
    { label: 'Total Projects', value: String(projectStatusStats.total), icon: <BarChart3 className="text-primary" />, trend: 'Live' },
    { label: 'Pending Projects', value: String(projectStatusStats.pending), icon: <AlertCircle className="text-slate-600" />, trend: 'Live' },
    { label: 'Ongoing Projects', value: String(projectStatusStats.ongoing), icon: <TrendingUp className="text-amber-600" />, trend: 'Live' },
    { label: 'Completed Projects', value: String(projectStatusStats.completed), icon: <ShieldCheck className="text-emerald-600" />, trend: 'Live' }
  ];

  const stateStats = useMemo(() => {
    const filtered = projects.filter(p => {
      const teamOk = overviewTeamId === 'ALL' ? true : String((p as any).teamId || '') === overviewTeamId;
      const stateOk = overviewState === 'ALL' ? true : String(p.state || '') === overviewState;
      return teamOk && stateOk;
    });

    const total = filtered.length || 1;
    const uk = filtered.filter(p => p.state === 'Uttarakhand').length;
    const up = filtered.filter(p => p.state === 'Uttar Pradesh').length;
    return {
      ukPct: Math.round((uk / total) * 100),
      upPct: Math.round((up / total) * 100),
      uk,
      up
    };
  }, [overviewState, overviewTeamId, projects]);

  const overviewMonthlySeries = useMemo(() => {
    const now = new Date();
    const months: { label: string; month: number; year: number; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleString(undefined, { month: 'short' }),
        month: d.getMonth(),
        year: d.getFullYear(),
        value: 0
      });
    }

    const startDateFor = (p: Project) => {
      const reg = p.steps.find(s => s.stepCode === 'REG');
      const dt = reg?.updatedAt || p.steps?.[0]?.updatedAt;
      return dt ? new Date(dt) : null;
    };

    const filtered = projects.filter(p => {
      const teamOk = overviewTeamId === 'ALL' ? true : String((p as any).teamId || '') === overviewTeamId;
      const stateOk = overviewState === 'ALL' ? true : String(p.state || '') === overviewState;
      return teamOk && stateOk;
    });

    filtered.forEach(p => {
      const sd = startDateFor(p);
      if (!sd) return;
      const idx = months.findIndex(m => m.year === sd.getFullYear() && m.month === sd.getMonth());
      if (idx >= 0) months[idx].value += 1;
    });

    return months;
  }, [overviewState, overviewTeamId, projects]);

  const overviewMonthlyCompletedSeries = useMemo(() => {
    const now = new Date();
    const months: { label: string; month: number; year: number; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleString(undefined, { month: 'short' }),
        month: d.getMonth(),
        year: d.getFullYear(),
        value: 0
      });
    }

    const completedDateFor = (p: Project) => {
      if (!p.steps?.length) return null;
      const allYes = p.steps.every(s => s.status === StepStatus.YES);
      if (!allYes) return null;
      const dates = p.steps
        .map(s => s.updatedAt)
        .filter(Boolean)
        .map(d => new Date(String(d)));
      if (dates.length === 0) return null;
      return new Date(Math.max(...dates.map(d => d.getTime())));
    };

    const filtered = projects.filter(p => {
      const teamOk = overviewTeamId === 'ALL' ? true : String((p as any).teamId || '') === overviewTeamId;
      const stateOk = overviewState === 'ALL' ? true : String(p.state || '') === overviewState;
      return teamOk && stateOk;
    });

    filtered.forEach(p => {
      const cd = completedDateFor(p);
      if (!cd) return;
      const idx = months.findIndex(m => m.year === cd.getFullYear() && m.month === cd.getMonth());
      if (idx >= 0) months[idx].value += 1;
    });

    return months;
  }, [overviewState, overviewTeamId, projects]);

  const overviewComboChart = useMemo(() => {
    const created = overviewMonthlySeries.map(m => m.value);
    const completed = overviewMonthlyCompletedSeries.map(m => m.value);

    const w = 478;
    const h = 220;
    const padL = 40;
    const padR = 40;
    const padT = 14;
    const padB = 34;

    const innerW = w - padL - padR;
    const innerH = h - padT - padB;

    const maxY = Math.max(1, ...created, ...completed);

    const n = Math.max(created.length, 1);
    const step = innerW / n;
    const barW = Math.max(6, step * 0.62);

    const yFor = (v: number) => padT + innerH * (1 - v / maxY);
    const xForIndex = (i: number) => padL + step * i + step / 2;

    const bars = created.map((v, i) => {
      const cx = xForIndex(i);
      const x = cx - barW / 2;
      const y = yFor(v);
      const height = padT + innerH - y;
      return { x, y, width: barW, height: Math.max(0, height) };
    });

    const linePoints = completed.map((v, i) => {
      const x = xForIndex(i);
      const y = yFor(v);
      return { x, y, value: v };
    });

    const lineD = linePoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(' ');

    const ticks = 4;
    const yTicks = Array.from({ length: ticks + 1 }).map((_, idx) => {
      const v = Math.round((maxY * idx) / ticks);
      const y = yFor(v);
      return { v, y };
    });

    return { w, h, padL, padR, padT, padB, innerW, innerH, bars, linePoints, lineD, yTicks, maxY };
  }, [overviewMonthlyCompletedSeries, overviewMonthlySeries]);

  const overviewStates = useMemo(() => {
    const unique = Array.from(new Set(projects.map(p => String(p.state || '')).filter(Boolean)));
    return unique.sort();
  }, [projects]);

  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjCode, setNewProjCode] = useState('');
  const [newProjCustomer, setNewProjCustomer] = useState('');
  const [newProjCity, setNewProjCity] = useState('');
  const [newProjState, setNewProjState] = useState<Project['state']>('Uttarakhand');
  const [newProjKw, setNewProjKw] = useState<number>(5);
  const [newProjWorkflow, setNewProjWorkflow] = useState<Project['workflowType']>('NON_LOAN');
  const [projError, setProjError] = useState('');

  const getAdminProjectStatus = (p: Project) => {
    const total = p.steps?.length || 0;
    if (total === 0) return 'PENDING' as const;
    const yesCount = (p.steps || []).filter(s => s.status === StepStatus.YES).length;
    const hasIssue = (p.steps || []).some(s => s.status === StepStatus.ISSUE);
    if (yesCount === total) return 'COMPLETED' as const;
    if (hasIssue) return 'ISSUE' as const;
    return yesCount > 0 ? 'ONGOING' as const : 'PENDING' as const;
  };

  const prevCompletedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const completedIds = new Set(projects.filter(p => getAdminProjectStatus(p) === 'COMPLETED').map(p => p.id));
    const prev = prevCompletedRef.current;
    let hasNewCompleted = false;
    completedIds.forEach(id => {
      if (!prev.has(id)) hasNewCompleted = true;
    });
    if (hasNewCompleted && adminProjectStatusTab !== 'COMPLETED') {
      setAdminProjectStatusTab('COMPLETED');
    }
    prevCompletedRef.current = completedIds;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects]);

  const getStartDateText = (p: Project) => {
    const reg = (p.steps || []).find(s => s.stepCode === 'REG');
    const dt = reg?.updatedAt || p.steps?.[0]?.updatedAt;
    if (!dt) return '—';
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString();
  };

  const createProject = async () => {
    setProjError('');
    if (!onUpdateProject) {
      setProjError('Project update handler is not available.');
      return;
    }
    if (!newProjCode || !newProjCustomer) {
      setProjError('Project Code and Customer Name are required.');
      return;
    }

    const base: Project = {
      id: newProjCode,
      customerName: newProjCustomer,
      city: newProjCity || 'NA',
      state: newProjState,
      capacityKW: Number(newProjKw) || 0,
      currentStepCode: '',
      workflowType: newProjWorkflow,
      steps: [],
      quotation: {
        lineItems: [],
        structureCharge: 'NORMAL',
        lumpSumCharge: 0,
        discountPercent: 0,
        isLocked: false
      },
      payments: {
        totalPaid: 0,
        milestones: { initial10: false, second80: false, final10: false },
        bypassApproved: false
      },
      pendingRequests: []
    };

    const withSteps = { ...base, steps: ensureProjectSteps(base) };
    const withCurrent = { ...withSteps, currentStepCode: withSteps.steps[0]?.stepCode || '' };
    const withFolder = ensureClientFolder(withCurrent);

    await onUpdateProject(withFolder);
    setShowCreateProject(false);
    setNewProjCode('');
    setNewProjCustomer('');
    setNewProjCity('');
    setNewProjState('Uttarakhand');
    setNewProjKw(5);
    setNewProjWorkflow('NON_LOAN');
  };

  const handleExport = (type: string) => {
    console.log(`Exporting ${type} to CSV...`);
    alert(`${type} export started. Your download will begin shortly.`);
  };

  const reportRows = useMemo(() => {
    const getProjectStartDate = (p: Project) => {
      const reg = p.steps.find(s => s.stepCode === 'REG');
      const dt = reg?.updatedAt || p.steps[0]?.updatedAt;
      return dt ? new Date(dt) : new Date(0);
    };

    const getStatus = (p: Project): ProjectReportStatus => {
      const total = p.steps.length;
      const yesCount = p.steps.filter(s => s.status === 'YES').length;
      if (total > 0 && yesCount === total) return 'COMPLETED';
      if (yesCount === 0) return 'PENDING';
      return 'ONGOING';
    };

    return projects.map(p => {
      const startDate = getProjectStartDate(p);
      const status = getStatus(p);
      return {
        id: p.id,
        customerName: p.customerName,
        city: p.city,
        state: p.state,
        workflowType: p.workflowType,
        currentStepCode: p.currentStepCode,
        status,
        startDate
      };
    });
  }, [projects]);

  const reportStates = useMemo(() => {
    const unique = Array.from(new Set(reportRows.map(r => r.state)));
    return unique.sort();
  }, [reportRows]);

  const reportMonths = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string }[] = [];
    for (let i = 0; i < 12; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleString(undefined, { month: 'short', year: 'numeric' });
      months.push({ key, label });
    }
    return months;
  }, []);

  const [reportState, setReportState] = useState<string>('ALL');
  const [reportMonth, setReportMonth] = useState<string>('ALL');
  const [reportStatus, setReportStatus] = useState<ProjectReportStatus | 'ALL'>('ALL');
  const [reportCurrentStatus, setReportCurrentStatus] = useState<string>('ALL');
  const [reportStartDate, setReportStartDate] = useState<string>('');
  const [reportEndDate, setReportEndDate] = useState<string>('');

  const reportCurrentStatuses = useMemo(() => {
    const unique = Array.from(new Set(reportRows.map(r => r.currentStepCode).filter(Boolean)));
    return unique.sort();
  }, [reportRows]);

  const filteredReportRows = useMemo(() => {
    return reportRows.filter(r => {
      const stateOk = reportState === 'ALL' ? true : r.state === reportState;
      const monthOk = reportMonth === 'ALL'
        ? true
        : `${r.startDate.getFullYear()}-${String(r.startDate.getMonth() + 1).padStart(2, '0')}` === reportMonth;
      const statusOk = reportStatus === 'ALL' ? true : r.status === reportStatus;
      const currentOk = reportCurrentStatus === 'ALL' ? true : r.currentStepCode === reportCurrentStatus;
      const startOk = !reportStartDate ? true : r.startDate >= new Date(`${reportStartDate}T00:00:00`);
      const endOk = !reportEndDate ? true : r.startDate <= new Date(`${reportEndDate}T23:59:59`);
      return stateOk && monthOk && statusOk && currentOk && startOk && endOk;
    });
  }, [reportCurrentStatus, reportEndDate, reportMonth, reportRows, reportStartDate, reportState, reportStatus]);

  const reportStats = useMemo(() => {
    const pending = filteredReportRows.filter(r => r.status === 'PENDING').length;
    const ongoing = filteredReportRows.filter(r => r.status === 'ONGOING').length;
    const completed = filteredReportRows.filter(r => r.status === 'COMPLETED').length;
    return { pending, ongoing, completed, total: filteredReportRows.length };
  }, [filteredReportRows]);

  const exportCsv = () => {
    const header = ['Customer', 'City', 'State', 'Workflow', 'Current Status', 'Status', 'Start Date'];
    const rows = filteredReportRows.map(r => [
      r.customerName,
      r.city,
      r.state,
      r.workflowType,
      r.currentStepCode,
      r.status,
      r.startDate.toISOString().slice(0, 10)
    ]);
    const csv = [header, ...rows]
      .map(cols => cols.map(c => `"${String(c).replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `admin-report-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const html = `
      <html>
        <head>
          <title>Admin Reports</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            h1 { margin: 0 0 12px 0; }
            .meta { color: #666; margin-bottom: 16px; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px; }
            th { background: #f5f5f5; text-align: left; }
          </style>
        </head>
        <body>
          <h1>Admin Reports</h1>
          <div class="meta">Generated: ${new Date().toLocaleString()} | State: ${reportState} | Month: ${reportMonth} | Status: ${reportStatus} | Current Status: ${reportCurrentStatus}</div>
          <div class="meta">Total: ${reportStats.total} | Pending: ${reportStats.pending} | Ongoing: ${reportStats.ongoing} | Completed: ${reportStats.completed}</div>
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>State</th>
                <th>City</th>
                <th>Workflow</th>
                <th>Current Status</th>
                <th>Status</th>
                <th>Start Date</th>
              </tr>
            </thead>
            <tbody>
              ${filteredReportRows.map(r => `
                <tr>
                  <td>${r.customerName}</td>
                  <td>${r.state}</td>
                  <td>${r.city}</td>
                  <td>${r.workflowType}</td>
                  <td>${r.currentStepCode}</td>
                  <td>${r.status}</td>
                  <td>${r.startDate.toISOString().slice(0, 10)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  const exportMaterialsPdf = () => {
    setMatError('');
    const code = String(matSystemFilter || '').trim().toUpperCase();
    if (!code) {
      setMatError('Please select a system type first.');
      return;
    }

    const systemName = (plantTypes || []).find(p => String(p.code || '').toUpperCase() === code)?.name || code.replaceAll('_', ' ');
    const mats = (materials || []).filter(m => templateMaterialIds.includes(m.id));

    const rows = mats.flatMap(m => {
      const opts = (materialOptions || []).filter(o => o.materialId === m.id);
      if (opts.length === 0) {
        return [{
          materialName: String(m.name || ''),
          optionName: '—',
          price: '—',
          ratePerWatt: '—'
        }];
      }
      return opts.map(o => ({
        materialName: String(m.name || ''),
        optionName: String(o.name || ''),
        price: o.price == null ? '—' : Number(o.price).toLocaleString('en-IN'),
        ratePerWatt: o.ratePerWatt == null ? '—' : Number(o.ratePerWatt).toLocaleString('en-IN')
      }));
    });

    const html = `
      <html>
        <head>
          <title>Materials - ${systemName}</title>
          <style>
            body { font-family: Arial, Helvetica, sans-serif; padding: 24px; color: #111; }
            h1 { margin: 0 0 6px; font-size: 20px; }
            .meta { color: #555; font-size: 12px; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #ddd; padding: 8px; font-size: 12px; vertical-align: top; }
            th { background: #f5f5f5; text-align: left; }
          </style>
        </head>
        <body>
          <h1>Materials - ${systemName}</h1>
          <div class="meta">Generated: ${new Date().toLocaleString()}</div>
          <table>
            <thead>
              <tr>
                <th>Material Name</th>
                <th>Option</th>
                <th>Price (₹)</th>
                <th>Rate/W</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td>${r.materialName}</td>
                  <td>${r.optionName}</td>
                  <td>${r.price}</td>
                  <td>${r.ratePerWatt}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;

    const w = window.open('', '_blank');
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  const renderContent = () => {
    switch (view) {
      case 'overview':
        return (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold hidden md:block">Dashboard Overview</h2>
              <div className="flex flex-wrap gap-3">
                <select
                  value={overviewTeamId}
                  onChange={(e) => setOverviewTeamId(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-700"
                >
                  <option value="ALL">All Teams</option>
                  {teams.filter(t => t.isActive).map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <select
                  value={overviewState}
                  onChange={(e) => setOverviewState(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-700"
                >
                  <option value="ALL">All States</option>
                  {overviewStates.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {(overviewTeamId !== 'ALL' || overviewState !== 'ALL') && (
                  <button
                    className="bg-white dark:bg-slate-900 px-4 py-2 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-700"
                    onClick={() => {
                      setOverviewTeamId('ALL');
                      setOverviewState('ALL');
                    }}
                  >
                    Clear Filters
                  </button>
                )}

                {showReviewImageSizeAlert && (
                  <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-950/60" onClick={() => setShowReviewImageSizeAlert(false)} />
                    <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
                      <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                        <div className="text-sm font-black text-slate-900">Invalid Image Size</div>
                        <button
                          type="button"
                          onClick={() => setShowReviewImageSizeAlert(false)}
                          className="h-8 w-8 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-black"
                          aria-label="Close"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="p-5">
                        <div className="text-sm font-bold text-slate-700">{reviewImageSizeAlertText}</div>
                        <div className="mt-4 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setShowReviewImageSizeAlert(false)}
                            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-black hover:bg-slate-800"
                          >
                            OK
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <button
                  className="bg-slate-50 dark:bg-slate-800 px-4 py-2 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-2"
                  onClick={() => handleExport('reports')}
                >
                  Last 7 Months <Calendar size={14} />
                </button>
                <button
                  className="bg-primary text-white text-xs font-bold px-4 py-2 rounded-full hover:shadow-lg transition-shadow flex items-center gap-2"
                  onClick={() => setShowCreateProject(true)}
                >
                  <Plus size={16} /> New Project
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, i) => (
                <div key={stat.label} className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">{stat.icon}</div>
                    <span className="text-emerald-500 text-xs font-bold">{stat.trend}</span>
                  </div>
                  <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                  <h3 className="text-2xl font-bold">{stat.value}</h3>
                </div>
              ))}
            </div>
            {showCreateProject && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCreateProject(false)} />
                <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl">
                  <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 dark:text-white tracking-tight">Create Project</h3>
                    <button onClick={() => setShowCreateProject(false)} className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-bold transition-colors">✕</button>
                  </div>
                  <div className="p-6 space-y-4">
                    {projError && (
                      <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-700 dark:text-rose-200 px-4 py-3 rounded-xl text-sm font-bold">
                        {projError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Project Code</label>
                        <input value={newProjCode} onChange={(e) => setNewProjCode(e.target.value)} placeholder="PRJ-2026-001" className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary/50" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Customer Name</label>
                        <input value={newProjCustomer} onChange={(e) => setNewProjCustomer(e.target.value)} className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary/50" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">City</label>
                        <input value={newProjCity} onChange={(e) => setNewProjCity(e.target.value)} className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary/50" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">State</label>
                        <select value={newProjState} onChange={(e) => setNewProjState(e.target.value as Project['state'])} className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/50">
                          <option value="Uttarakhand">Uttarakhand</option>
                          <option value="Uttar Pradesh">Uttar Pradesh</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Capacity (kW)</label>
                        <input type="number" value={newProjKw} onChange={(e) => setNewProjKw(Number(e.target.value))} className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary/50" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Workflow Type</label>
                        <select value={newProjWorkflow} onChange={(e) => setNewProjWorkflow(e.target.value as Project['workflowType'])} className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/50">
                          <option value="NON_LOAN">NON_LOAN</option>
                          <option value="LOAN">LOAN</option>
                          <option value="CASH">CASH</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                      <button onClick={() => setShowCreateProject(false)} className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
                      <button onClick={createProject} className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold hover:shadow-lg transition-shadow">Create</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showEditStreetLight && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowEditStreetLight(false); setStreetLightEditRow(null); }} />
                <div className="relative w-full max-w-2xl max-h-[90vh] bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-slate-200/70 overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50 to-white flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">Edit Street Light</div>
                    </div>
                    <button onClick={() => { setShowEditStreetLight(false); setStreetLightEditRow(null); }} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
                  </div>

                  <div className="p-6 space-y-4">
                    {streetLightError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {streetLightError}
                      </div>
                    )}

                    {(() => {
                      const qtyCol = streetLightsColumns.find(c => String(c).toLowerCase() === 'quantity')
                        || streetLightsColumns.find(c => String(c).toLowerCase() === 'qty')
                        || streetLightsColumns.find(c => String(c).toLowerCase().includes('quantity'));
                      const qtyVal = qtyCol ? Number(streetLightDraft?.[qtyCol] ?? '') : NaN;
                      const extra = Number(streetLightDraft?.small_qty_extra_charge ?? '1200');
                      const shouldApply = Number.isFinite(qtyVal) && qtyVal > 0 && qtyVal < 50;

                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Extra Charge if Quantity &lt; 50 (₹)</label>
                            <div className="-mt-1 mb-2 text-[11px] font-bold text-slate-500">
                              Note: If quantity is less than 50, this extra charge will be added to the total.
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                              <input
                                value={streetLightDraft?.small_qty_extra_charge ?? '1200'}
                                onChange={(e) => setStreetLightDraft(prev => ({ ...(prev || {}), small_qty_extra_charge: e.target.value }))}
                                className="w-full sm:w-64 px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
                                inputMode="numeric"
                              />
                              {qtyCol && shouldApply && (
                                <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black">
                                  Qty {qtyVal} &lt; 50 → + ₹{Number.isFinite(extra) ? extra : 1200}
                                </div>
                              )}
                              {qtyCol && Number.isFinite(qtyVal) && qtyVal >= 50 && (
                                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-black">
                                  Qty {qtyVal} ≥ 50 → No extra charge
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {streetLightsColumns.filter(c => String(c).toLowerCase() !== 'small_qty_extra_charge').map(col => (
                        <div key={col}>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{String(col).replaceAll('_', ' ').replaceAll('-', ' ')}</label>
                          <input
                            value={streetLightDraft?.[col] ?? ''}
                            onChange={(e) => setStreetLightDraft(prev => {
                              const next = { ...(prev || {}), [col]: e.target.value } as Record<string, any>;

                              const qtyCol = streetLightsColumns.find(c => String(c).toLowerCase() === 'quantity')
                                || streetLightsColumns.find(c => String(c).toLowerCase() === 'qty')
                                || streetLightsColumns.find(c => String(c).toLowerCase().includes('quantity'));

                              const rateCol = streetLightsColumns.find(c => ['rate', 'unit_rate', 'unitrate', 'unit_price', 'unitprice', 'price', 'per_unit', 'perunit']
                                .some(k => String(c).toLowerCase() === k || String(c).toLowerCase().includes(k)));

                              const totalCol = streetLightsColumns.find(c => ['total', 'amount', 'final', 'net', 'grand']
                                .some(k => String(c).toLowerCase() === k || String(c).toLowerCase().includes(k)));

                              const qtyVal = qtyCol ? Number(next?.[qtyCol] ?? '') : NaN;
                              const rateVal = rateCol ? Number(next?.[rateCol] ?? '') : NaN;
                              const extra = Number(next?.small_qty_extra_charge ?? '1200');

                              if (totalCol && Number.isFinite(qtyVal) && Number.isFinite(rateVal)) {
                                const add = (qtyVal > 0 && qtyVal < 50) ? (Number.isFinite(extra) ? extra : 1200) : 0;
                                next[totalCol] = String((qtyVal * rateVal) + add);
                              }

                              return next;
                            })}
                            className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end gap-3">
                    <button
                      onClick={() => { setShowEditStreetLight(false); setStreetLightEditRow(null); }}
                      className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                      disabled={streetLightLoading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={saveStreetLightRow}
                      disabled={streetLightLoading}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-black shadow-sm hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        );

      case 'reviews':
        return (
          <div className="space-y-6">
            <div className="bg-white/70 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-slate-200/70 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Reviews</h2>
                <p className="text-sm text-slate-400">Create reviews to show in quotation PDF</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={reviewRatingFilter}
                  onChange={(e) => {
                    const v = String(e.target.value);
                    setReviewRatingFilter(v === 'ALL' ? 'ALL' : Number(v));
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200/80 bg-white/70 text-slate-900 text-xs font-black hover:bg-white transition-colors"
                >
                  <option value="ALL">All Ratings</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}+</option>
                  ))}
                </select>
              </div>
            </div>

            {reviewError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                {reviewError}
              </div>
            )}

            <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200/70 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200/70 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
                <div className="text-sm font-black text-slate-900">All Reviews</div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Customer</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Rating</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Text</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Image</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-slate-700 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100">
                    {filteredAdminReviews.map(r => (
                      <tr key={r.id} className="hover:bg-primary/5 transition-all duration-150">
                        <td className="px-6 py-4">
                          <div className="text-sm font-semibold text-slate-900">{r.customerName || '—'}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="inline-flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                size={14}
                                className={i < (r.rating || 0) ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-700 font-semibold">
                          <div className="max-w-[520px] line-clamp-3">{r.reviewText || '—'}</div>
                        </td>
                        <td className="px-6 py-4">
                          {r.imageData ? (
                            <img src={r.imageData} className="h-12 w-12 rounded-lg object-cover border border-slate-200" />
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${r.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{r.isActive ? 'Active' : 'Inactive'}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2 flex-nowrap">
                            <button
                              onClick={() => openViewReview(r)}
                              className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                              disabled={reviewLoading}
                              title="View"
                              aria-label="View"
                            >
                              <Eye size={16} />
                            </button>
                            <button
                              onClick={() => openEditReview(r)}
                              className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-primary hover:bg-primary/5"
                              disabled={reviewLoading}
                              title="Edit"
                              aria-label="Edit"
                            >
                              <Pencil size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {!reviewLoading && filteredAdminReviews.length === 0 && (
                      <tr>
                        <td className="px-6 py-10 text-center text-slate-400" colSpan={6}>No reviews found.</td>
                      </tr>
                    )}
                    {reviewLoading && (
                      <tr>
                        <td className="px-6 py-10 text-center text-slate-400" colSpan={6}>Loading...</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {showCreateReview && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowCreateReview(false)} />
                <div className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
                  <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between shrink-0">
                    <div>
                      <h3 className="text-lg font-black text-slate-900">{reviewMode === 'edit' ? 'Edit Review' : 'Create Review'}</h3>
                      <div className="text-xs font-semibold text-slate-500">This will appear in Quotation PDF</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateReview(false)}
                      className="h-9 w-9 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-black"
                      aria-label="Close"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto flex-1 min-h-0">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Customer Name</label>
                      <input value={reviewCustomerName} onChange={(e) => setReviewCustomerName(e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-primary/30 outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Star Rating</label>
                      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => {
                            const n = i + 1;
                            const active = n <= (reviewRating || 0);
                            return (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setReviewRating(n)}
                                className="p-1 rounded-lg hover:bg-slate-50"
                                title={`${n} star`}
                              >
                                <Star size={18} className={active ? 'text-amber-500 fill-amber-500' : 'text-slate-300'} />
                              </button>
                            );
                          })}
                        </div>
                        <div className="ml-auto text-xs font-black text-slate-700">{reviewRating}/5</div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label>
                      <select value={reviewActive ? 'ACTIVE' : 'INACTIVE'} onChange={(e) => setReviewActive(e.target.value === 'ACTIVE')} className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-primary/30 outline-none">
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Review Text</label>
                      {(() => {
                        const maxChars = 400;
                        const maxWords = 80;
                        const words = String(reviewText || '').trim().split(/\s+/).filter(Boolean);
                        return (
                          <>
                            <textarea
                              value={reviewText}
                              onChange={(e) => setReviewText(e.target.value)}
                              rows={6}
                              maxLength={maxChars}
                              className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-primary/30 outline-none"
                            />
                            <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-slate-500">
                              <div>Max {maxChars} chars / {maxWords} words</div>
                              <div>
                                {String(reviewText || '').length}/{maxChars} chars • {words.length}/{maxWords} words
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Image</label>
                      <div className="flex flex-col md:flex-row md:items-center gap-4">
                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs font-black hover:bg-slate-50 cursor-pointer">
                            Choose Image
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  const dataUrl = String(reader.result || '');
                                  setReviewImageData(dataUrl);
                                  setReviewImageSize(null);
                                  if (!dataUrl) return;
                                  const img = new Image();
                                  img.onload = () => {
                                    const w = Number(img.naturalWidth || 0);
                                    const h = Number(img.naturalHeight || 0);
                                    setReviewImageSize({ width: w, height: h });

                                    const isSquare = w > 0 && h > 0 && w === h;
                                    const meetsMin = w >= requiredReviewImageMinPx && h >= requiredReviewImageMinPx;
                                    if (!isSquare || !meetsMin) {
                                      setReviewImageSizeAlertText(
                                        `Image size should be square and minimum ${requiredReviewImageMinPx}×${requiredReviewImageMinPx}px. Selected: ${w}×${h}px.`
                                      );
                                      setShowReviewImageSizeAlert(true);
                                    }
                                  };
                                  img.src = dataUrl;
                                };
                                reader.readAsDataURL(f);
                              }}
                              className="hidden"
                            />
                          </label>
                          {reviewImageData ? (
                            <button
                              type="button"
                              onClick={() => { setReviewImageData(''); setReviewImageSize(null); }}
                              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-black hover:bg-slate-50"
                            >
                              Remove
                            </button>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-4">
                          {reviewImageData ? (
                            <img src={reviewImageData} className="h-24 w-24 rounded-2xl object-cover border border-slate-200" />
                          ) : (
                            <div className="h-24 w-24 rounded-2xl border border-dashed border-slate-300 bg-slate-50" />
                          )}
                          <div className="text-xs text-slate-500 font-semibold">
                            <div>Recommended: square image</div>
                            <div className="mt-1">Required: {requiredReviewImageMinPx}×{requiredReviewImageMinPx}px or more (Square)</div>
                            {reviewImageSize ? (
                              <div className="mt-1">Size: {reviewImageSize.width} × {reviewImageSize.height}px</div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0 bg-white">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateReview(false);
                        setReviewMode('create');
                        setEditReviewId(null);
                      }}
                      className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-black text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={reviewMode === 'edit' ? updateReview : createReview}
                      disabled={reviewLoading}
                      className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-black disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showViewReview && selectedReview && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowViewReview(false)} />
                <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-black text-slate-900">Review</h3>
                      <div className="text-xs font-semibold text-slate-500">Preview</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowViewReview(false)}
                      className="h-9 w-9 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-black"
                      aria-label="Close"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="p-6 space-y-5">
                    <div className="flex items-start gap-4">
                      {selectedReview.imageData ? (
                        <img
                          src={selectedReview.imageData}
                          className="h-24 w-24 rounded-2xl object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="h-24 w-24 rounded-2xl border border-dashed border-slate-300 bg-slate-50" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-base font-black text-slate-900 truncate">{selectedReview.customerName || '—'}</div>
                        <div className="mt-2 inline-flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={16}
                              className={i < (selectedReview.rating || 0) ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}
                            />
                          ))}
                          <span className="ml-2 text-xs font-black text-slate-700">{selectedReview.rating}/5</span>
                        </div>
                        <div className="mt-2">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${selectedReview.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{selectedReview.isActive ? 'Active' : 'Inactive'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                      <div className="text-xs font-black text-slate-600 uppercase tracking-wider">Review Text</div>
                      <div className="mt-2 text-sm font-semibold text-slate-800 whitespace-pre-wrap">{selectedReview.reviewText || '—'}</div>
                    </div>
                  </div>

                  <div className="px-6 pb-6 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowViewReview(false)}
                      className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-black text-slate-700 hover:bg-slate-50"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showEditStructurePrice && (structureEditRow || selectedStructureRow) && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowEditStructurePrice(false); setStructureEditRow(null); }} />
                <div className="relative w-full max-w-lg bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
                  <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50/80 to-white/70 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">Edit Structure Price</div>
                      <div className="text-xs text-slate-500 font-semibold">{structureLabel(structureEditRow || selectedStructureRow)}</div>
                    </div>
                    <button onClick={() => { setShowEditStructurePrice(false); setStructureEditRow(null); }} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
                  </div>

                  <div className="p-6 space-y-4">
                    {structuresError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {structuresError}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">System Type</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI'] as const).map(t => (
                          <label key={t} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200/80 bg-white/60 text-sm font-bold text-slate-700">
                            <input
                              type="checkbox"
                              checked={structureSystemTypesDraft.includes(t)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setStructureSystemTypesDraft(prev => {
                                  const curr = Array.isArray(prev) ? prev : [];
                                  if (checked) return curr.includes(t) ? curr : [...curr, t];
                                  return curr.filter(x => x !== t);
                                });
                              }}
                            />
                            <span>{t}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Price</label>
                      <input
                        type="number"
                        value={structurePriceDraft}
                        onChange={(e) => setStructurePriceDraft(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end gap-3">
                    <button
                      onClick={() => { setShowEditStructurePrice(false); setStructureEditRow(null); }}
                      className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                      disabled={structuresLoading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={saveStructurePrice}
                      disabled={structuresLoading}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-black shadow-sm hover:bg-slate-900 hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showEditWaterHeater && waterHeaterEditRow && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowEditWaterHeater(false); setWaterHeaterEditRow(null); }} />
                <div className="relative w-full max-w-2xl bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
                  <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50/80 to-white/70 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">Edit Water Heater</div>
                    </div>
                    <button onClick={() => { setShowEditWaterHeater(false); setWaterHeaterEditRow(null); }} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
                  </div>

                  <div className="p-6 space-y-4 max-h-[72vh] overflow-auto">
                    {waterHeaterError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {waterHeaterError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {waterHeatersColumns.map((col) => (
                        <div key={col}>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                            {String(col).replaceAll('_', ' ').replaceAll('-', ' ')}
                          </label>
                          <input
                            value={waterHeaterDraft?.[col] ?? ''}
                            onChange={(e) => setWaterHeaterDraft(prev => ({ ...(prev || {}), [col]: e.target.value }))}
                            className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end gap-3">
                    <button
                      onClick={() => { setShowEditWaterHeater(false); setWaterHeaterEditRow(null); }}
                      className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                      disabled={waterHeaterLoading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={saveWaterHeaterRow}
                      disabled={waterHeaterLoading}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-black shadow-sm hover:bg-slate-900 hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'street_lights':
        return (
          <div className="space-y-6">
            <div className="bg-white/70 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-slate-200/70 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Street Light</h2>
                <p className="text-sm text-slate-400">Street light details</p>
              </div>
            </div>

            {streetLightError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                {streetLightError}
              </div>
            )}

            <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200/70 overflow-visible">
              <div className="px-6 py-4 border-b border-slate-200/70 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
                <div className="text-sm font-black text-slate-900">Street Light (All Details)</div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                  <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                    <tr>
                      {streetLightsColumns.map(col => (
                        <th
                          key={col}
                          className="px-4 py-3 text-left text-[11px] font-black text-slate-700 uppercase tracking-wider whitespace-nowrap"
                        >
                          {String(col)
                            .replaceAll('_', ' ')
                            .replaceAll('-', ' ')
                            .toLowerCase()
                            .split(' ')
                            .filter(Boolean)
                            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                            .join(' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100">
                    {streetLightsRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-primary/5 transition-all duration-150">
                        {streetLightsColumns.map(col => (
                          <td key={col} className="px-4 py-3 text-slate-700 font-semibold whitespace-nowrap">
                            {row?.[col] == null || row?.[col] === '' ? '—' : String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}

                    {!streetLightLoading && streetLightsRows.length === 0 && (
                      <tr>
                        <td
                          className="px-6 py-10 text-center text-slate-400"
                          colSpan={Math.max(1, streetLightsColumns.length)}
                        >
                          No street lights found.
                        </td>
                      </tr>
                    )}
                    {streetLightLoading && (
                      <tr>
                        <td
                          className="px-6 py-10 text-center text-slate-400"
                          colSpan={Math.max(1, streetLightsColumns.length)}
                        >
                          Loading...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'projects': {
        const q = adminProjectSearch.trim().toLowerCase();
        const baseRows = !q
          ? projects
          : projects.filter(p =>
            String(p.customerName || '').toLowerCase().includes(q) ||
            String(p.id || '').toLowerCase().includes(q) ||
            String(p.city || '').toLowerCase().includes(q) ||
            String(p.state || '').toLowerCase().includes(q)
          );

        const getProgress = (p: Project) => {
          const total = p.steps?.length || 0;
          const yesCount = (p.steps || []).filter(s => s.status === StepStatus.YES).length;
          const pct = total > 0 ? Math.round((yesCount / total) * 100) : 0;
          return { pct, yesCount, total };
        };

        const statusCounts = { pending: 0, ongoing: 0, completed: 0 };
        baseRows.forEach(p => {
          const st = getAdminProjectStatus(p);
          if (st === 'COMPLETED') statusCounts.completed += 1;
          else if (st === 'ONGOING' || st === 'ISSUE') statusCounts.ongoing += 1;
          else statusCounts.pending += 1;
        });

        const rows = baseRows.filter(p => {
          const st = getAdminProjectStatus(p);
          if (adminProjectStatusTab === 'COMPLETED') return st === 'COMPLETED';
          if (adminProjectStatusTab === 'PENDING') return st === 'PENDING';
          return st === 'ONGOING' || st === 'ISSUE';
        });

        return (
          <div className="space-y-6">
            <div className="bg-white/70 dark:bg-slate-950/40 backdrop-blur-xl p-6 rounded-3xl border border-slate-200/70 dark:border-slate-800/60 shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-center gap-4">
                <div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Projects</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400 font-semibold">Track all projects and jump to details</div>
                </div>
                <div className="relative w-full lg:max-w-[520px] lg:justify-self-center">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={adminProjectSearch}
                    onChange={(e) => setAdminProjectSearch(e.target.value)}
                    placeholder="Search by customer, project ID, city, state..."
                    className="w-full pl-12 pr-4 py-3 bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 rounded-2xl text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div className="inline-flex items-center gap-2 bg-white/60 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-700/60 rounded-2xl p-2 lg:justify-self-end overflow-x-auto max-w-full">
                  <button
                    onClick={() => setAdminProjectStatusTab('PENDING')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${adminProjectStatusTab === 'PENDING' ? 'bg-slate-900 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Pending ({statusCounts.pending})
                  </button>
                  <button
                    onClick={() => setAdminProjectStatusTab('ONGOING')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${adminProjectStatusTab === 'ONGOING' ? 'bg-primary/15 text-primary border border-primary/15' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Ongoing ({statusCounts.ongoing})
                  </button>
                  <button
                    onClick={() => setAdminProjectStatusTab('COMPLETED')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${adminProjectStatusTab === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 border border-emerald-500/15' : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-900/60'}`}
                  >
                    Completed ({statusCounts.completed})
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {rows.map(p => {
                const status = getAdminProjectStatus(p);
                const prog = getProgress(p);

                return (
                  <div
                    key={p.id}
                    className="rounded-3xl border border-slate-200/70 dark:border-slate-800/60 bg-white/60 dark:bg-slate-900/40 p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-lg font-black text-slate-900 dark:text-white">{p.customerName}</div>
                        <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Start Date: {getStartDateText(p)}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                          <span className="text-slate-500 dark:text-slate-400">{p.city}</span>
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/15">{String(p.workflowType || '').replaceAll('_', ' ')}</span>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 border-emerald-500/15'
                          : status === 'ISSUE'
                            ? 'bg-rose-500/10 text-rose-700 dark:text-rose-200 border-rose-500/15'
                            : status === 'ONGOING'
                              ? 'bg-primary/10 text-primary border-primary/15'
                              : 'bg-slate-100/70 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60'
                          }`}>
                          {status === 'COMPLETED' ? 'Completed' : status === 'ISSUE' ? 'Blocked' : status === 'ONGOING' ? 'Ongoing' : 'Pending'}
                        </div>
                        <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{prog.pct}% • {prog.yesCount}/{prog.total} steps</div>
                      </div>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-center justify-between">
                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Workflow Timeline</div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Current: {p.currentStepCode || '—'}</div>
                      </div>

                      <div className="mt-3 rounded-3xl border border-sky-500/20 bg-sky-950/70 dark:bg-sky-950/50 p-4 overflow-hidden">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-[10px] font-black uppercase tracking-widest text-sky-200/85">Timeline</div>
                          <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-sky-200/70">
                            <div className="inline-flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-sky-400" /> Completed
                            </div>
                            <div className="inline-flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-amber-400" /> In Progress
                            </div>
                            <div className="inline-flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-slate-400" /> Pending
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 overflow-x-auto" style={{ scrollbarGutter: 'stable' }}>
                          <div
                            className="relative w-max min-w-full pb-2"
                            style={{
                              scrollbarWidth: 'thin' as any,
                              scrollbarColor: 'rgba(56,189,248,0.55) rgba(148,163,184,0.15)'
                            }}
                          >
                            {(() => {
                              const steps = (p.steps || []);
                              const n = steps.length;
                              const currentIdx = Math.max(0, steps.findIndex(x => x.stepCode === p.currentStepCode));
                              const lastDone = Math.max(-1, ...steps.map((x, i) => (x.status === StepStatus.YES ? i : -1)));
                              const fillIdx = Math.max(lastDone, -1);
                              const base = n > 1 ? (fillIdx / (n - 1)) * 100 : 0;
                              const partial = n > 1 && currentIdx > fillIdx ? (0.5 / (n - 1)) * 100 : 0;
                              const pct = Math.max(0, Math.min(100, base + partial));

                              return (
                                <div className="absolute left-4 right-4 top-4 h-[2px]">
                                  <div className="absolute inset-0 bg-sky-200/15" />
                                  <div className="absolute inset-y-0 left-0 bg-sky-400/60" style={{ width: `${pct}%` }} />
                                </div>
                              );
                            })()}
                            <div className="inline-flex items-start gap-4 pr-4">
                              {(p.steps || []).map((s, idx) => {
                                const isCurrent = s.stepCode === p.currentStepCode && s.status !== StepStatus.YES;
                                const isCompleted = s.status === StepStatus.YES;
                                const isIssue = s.status === StepStatus.ISSUE;

                                const dotClass = isIssue
                                  ? 'bg-rose-500 ring-rose-500/30'
                                  : isCurrent
                                    ? 'bg-amber-400 ring-amber-400/30'
                                    : isCompleted
                                      ? 'bg-sky-400 ring-sky-400/30'
                                      : 'bg-slate-400 ring-slate-400/20';

                                const labelClass = isIssue
                                  ? 'text-rose-200'
                                  : isCurrent
                                    ? 'text-amber-200'
                                    : isCompleted
                                      ? 'text-sky-200'
                                      : 'text-sky-200/70';

                                return (
                                  <div key={s.stepCode} className="flex flex-col items-center text-center w-20 shrink-0">
                                    <div className={`w-9 h-9 rounded-full ring-4 ${dotClass} flex items-center justify-center text-[11px] font-black text-slate-950`}>
                                      {idx + 1}
                                    </div>
                                    <div
                                      title={s.stepCode.replaceAll('_', ' ')}
                                      className={`mt-2 text-[10px] font-black uppercase tracking-widest ${labelClass} whitespace-nowrap overflow-hidden text-ellipsis max-w-[5.5rem]`}
                                    >
                                      {s.stepCode.replaceAll('_', ' ')}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })}

              {rows.length === 0 && (
                <div className="rounded-3xl border border-dashed border-slate-300/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/40 p-10 text-center text-slate-500 dark:text-slate-400">
                  No projects match your search.
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'plant_types':
        return (
          <div className="space-y-6">
            <div className="bg-white/70 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-slate-200/70 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Plant Types Master</h2>
                <p className="text-sm text-slate-400">Manage plant types used for quotation templates and system selection</p>
              </div>
              <button onClick={() => { setPlantCode(''); setPlantName(''); setShowCreatePlant(true); }} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-black shadow-sm hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center gap-2">
                <Plus size={18} /> Add Plant Type
              </button>
            </div>

            {plantError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm">{plantError}</div>
            )}

            <div className="bg-white/70 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200/70 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-slate-500 font-black uppercase tracking-widest text-[10px]">
                  <tr>
                    <th className="px-6 py-4">Code</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plantTypes.map(pt => (
                    <tr key={pt.id} className="hover:bg-white/60 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-800">{pt.code}</td>
                      <td className="px-6 py-4 text-slate-700">{pt.name}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${pt.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{pt.isActive ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => openEditPlantType(pt)} className="px-4 py-2 rounded-xl border border-slate-200/80 bg-white/60 text-slate-800 text-xs font-black hover:bg-white transition-colors">
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!plantLoading && plantTypes.length === 0 && (
                    <tr>
                      <td className="px-6 py-10 text-center text-slate-400" colSpan={4}>No plant types found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {(showCreatePlant || showEditPlant) && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowCreatePlant(false); setShowEditPlant(false); }} />
                <div className="relative w-full max-w-lg rounded-2xl bg-white/80 backdrop-blur-2xl shadow-2xl border border-slate-200/70 overflow-hidden">
                  <div className="p-6">
                    <div className="text-lg font-black text-slate-900 tracking-tight">{showEditPlant ? 'Edit Plant Type' : 'Add Plant Type'}</div>
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Code</label>
                        <input value={plantCode} onChange={(e) => setPlantCode(e.target.value)} className="w-full px-3 py-2 border border-slate-200/80 rounded-xl bg-white/70 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="ON_GRID" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Name</label>
                        <input value={plantName} onChange={(e) => setPlantName(e.target.value)} className="w-full px-3 py-2 border border-slate-200/80 rounded-xl bg-white/70 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" placeholder="On-Grid" />
                      </div>
                      {showEditPlant && (
                        <div className="md:col-span-2 flex items-center gap-2">
                          <input type="checkbox" checked={plantActive} onChange={(e) => setPlantActive(e.target.checked)} />
                          <span className="text-sm text-slate-700">Active</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-6 flex items-center justify-end gap-2">
                      <button onClick={() => { setShowCreatePlant(false); setShowEditPlant(false); }} className="px-3 py-2 rounded-xl border border-slate-200/80 bg-white/60 text-slate-800 text-sm font-black hover:bg-white transition-colors">Cancel</button>
                      <button
                        onClick={() => (showEditPlant ? savePlantType() : createPlantType())}
                        disabled={plantLoading}
                        className="px-3 py-2 rounded-xl bg-primary text-white text-sm font-black shadow-sm hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        );

      case 'materials':
        return (
          <div className="h-full min-h-0 flex flex-col gap-6 overflow-hidden">
            <div className="shrink-0 bg-white/70 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-slate-200/70 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Materials Master</h2>
                <p className="text-sm text-slate-400">Manage materials + options used in quotation</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-2 bg-white/60 border border-slate-200/70 rounded-2xl p-2 flex-nowrap overflow-x-auto max-w-full">
                  <button
                    type="button"
                    onClick={() => setMaterialsSubView('materials')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors whitespace-nowrap ${materialsSubView === 'materials' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white/60'}`}
                  >
                    Material List
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaterialsSubView('pricing')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors whitespace-nowrap ${materialsSubView === 'pricing' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white/60'}`}
                  >
                    Pricing List
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaterialsSubView('structures')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors whitespace-nowrap ${materialsSubView === 'structures' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white/60'}`}
                  >
                    Structure Type
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaterialsSubView('street_lights')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors whitespace-nowrap ${materialsSubView === 'street_lights' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white/60'}`}
                  >
                    Street Light
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaterialsSubView('water_heaters')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors whitespace-nowrap ${materialsSubView === 'water_heaters' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white/60'}`}
                  >
                    Water Heater
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaterialsSubView('misc_charges')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors whitespace-nowrap ${materialsSubView === 'misc_charges' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white/60'}`}
                  >
                    Miscellaneous Charges
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaterialsSubView('pdf_validity')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors whitespace-nowrap ${materialsSubView === 'pdf_validity' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-white/60'}`}
                  >
                    PDF Validity
                  </button>
                </div>
              </div>
            </div>

            {(templateError || matError) && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                {templateError || matError}
              </div>
            )}

            {materialsSubView === 'materials' && (
              <div className="shrink-0 relative z-20 bg-gradient-to-br from-white to-slate-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-lg border border-slate-200/70">
                <div className="max-w-sm space-y-2">
                  <label className="flex items-center text-xs font-bold text-slate-600 uppercase tracking-wider">
                    <Filter className="h-3 w-3 mr-1.5" />
                    System Type
                  </label>
                  <select
                    value={matSystemFilter}
                    onChange={(e) => setMatSystemFilter(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-medium shadow-sm focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all duration-200"
                  >
                    <option value="">Select system type</option>
                    {(plantTypes.length > 0 ? plantTypes : [
                      { id: 'ON_GRID', code: 'ON_GRID', name: 'On-Grid', isActive: true },
                      { id: 'OFF_GRID', code: 'OFF_GRID', name: 'Off-Grid', isActive: true },
                      { id: 'HYBRID', code: 'HYBRID', name: 'Hybrid', isActive: true },
                      { id: 'ATTA_CHAKKI', code: 'ATTA_CHAKKI', name: 'Aata Chakki', isActive: true }
                    ]).filter(p => p.isActive).map(pt => (
                      <option key={pt.id} value={pt.code}>{pt.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {materialsSubView === 'pricing' && (
              <div className="shrink-0 relative z-20 bg-gradient-to-br from-white to-slate-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-lg border border-slate-200/70">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="flex items-center text-xs font-bold text-slate-600 uppercase tracking-wider">
                      <Filter className="h-3 w-3 mr-1.5" />
                      Material
                    </label>
                    <div ref={pricingMaterialDropdownRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setPricingMaterialDropdownOpen(v => !v)}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-medium shadow-sm focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all duration-200 flex items-center justify-between gap-3"
                      >
                        <span className="truncate">
                          {pricingMaterialName === 'ALL' ? 'Select material (All)' : pricingMaterialName}
                        </span>
                        <ChevronDown size={16} className={`shrink-0 text-slate-500 transition-transform ${pricingMaterialDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>

                      {pricingMaterialDropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                          <div className="max-h-72 overflow-auto">
                            <button
                              type="button"
                              onClick={() => {
                                setPricingMaterialName('ALL');
                                setPricingMaterialDropdownOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2 text-sm font-semibold hover:bg-slate-50 ${pricingMaterialName === 'ALL' ? 'bg-slate-50' : ''}`}
                            >
                              Select material (All)
                            </button>
                            {pricingMaterialNames.map((name) => (
                              <button
                                key={name}
                                type="button"
                                onClick={() => {
                                  setPricingMaterialName(name);
                                  setPricingMaterialDropdownOpen(false);
                                }}
                                className={`w-full text-left px-4 py-2 text-sm font-semibold hover:bg-slate-50 ${pricingMaterialName === name ? 'bg-slate-50' : ''}`}
                              >
                                {name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="relative z-0 bg-white/70 backdrop-blur-xl rounded-2xl shadow-sm border border-slate-200/70 flex-1 min-h-0 flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200/70 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-white">
                <div className="flex items-center">
                  <div className="h-8 w-8 bg-primary/10 rounded-lg flex items-center justify-center mr-3">
                    <Box className="h-4 w-4 text-primary" />
                  </div>
                  <div className="text-sm font-black text-slate-900">{materialsSubView === 'materials' ? 'Materials List' : materialsSubView === 'pricing' ? 'Pricing List' : materialsSubView === 'structures' ? 'Structure Type' : materialsSubView === 'street_lights' ? 'Street Light' : materialsSubView === 'water_heaters' ? 'Water Heater' : materialsSubView === 'misc_charges' ? 'Miscellaneous Charges' : 'PDF Validity'}</div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-xs font-semibold text-slate-500">
                    {materialsSubView !== 'structures' && materialsSubView !== 'street_lights' && matSystemFilter ? (
                      templateLoading ? (
                        <span className="flex items-center">
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary mr-2"></div>
                          Loading template...
                        </span>
                      ) : (
                        <span className="flex items-center">
                          <div className="h-2 w-2 bg-blue-400 rounded-full mr-2"></div>
                          {templateMaterialIds.length} template items
                        </span>
                      )
                    ) : (
                      <span className="flex items-center">
                        <div className="h-2 w-2 bg-slate-300 rounded-full mr-2"></div>
                        Select a system type
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto">
                {materialsSubView === 'pdf_validity' ? (
                  <div className="p-6">
                    {pdfValidityError && (
                      <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {pdfValidityError}
                      </div>
                    )}
                    <div className="max-w-xl bg-white/60 rounded-2xl border border-slate-200/70 p-6">
                      <div className="text-base font-black text-slate-900">Quotation PDF Validity</div>
                      <div className="mt-1 text-sm text-slate-500 font-semibold">Admin can control how many days the quotation PDF remains valid.</div>
                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Validity (days)</label>
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={pdfValidityDays}
                            onChange={(e) => setPdfValidityDays(Number(e.target.value))}
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-primary/30 outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={savePdfValidity}
                          disabled={pdfValidityLoading}
                          className="h-11 px-5 rounded-xl bg-primary text-white text-sm font-black shadow-sm hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                        >
                          {pdfValidityLoading ? 'Saving…' : 'Save'}
                        </button>
                      </div>
                      <div className="mt-3 text-[11px] font-bold text-slate-500">Note: This is used in the PDF as “Valid for X days”.</div>
                    </div>
                  </div>
                ) : materialsSubView === 'misc_charges' ? (
                  <div className="p-6">
                    {miscChargesError && (
                      <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {miscChargesError}
                      </div>
                    )}

                    {miscChargesLoading ? (
                      <div className="p-10 text-center text-slate-500">Loading miscellaneous charges...</div>
                    ) : (
                      <div className="overflow-x-auto border border-slate-200/50 rounded-xl">
                        <table className="w-full text-sm">
                          <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                            <tr>
                              <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider">KW Range</th>
                              <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider">Price</th>
                              <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider">Applies To All</th>
                              <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider">System Type</th>
                              <th className="px-6 py-4 text-right text-xs font-black text-slate-600 uppercase tracking-wider">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {miscChargesRows.map((r, idx) => {
                              const minKw = (r as any)?.min_kw;
                              const maxKw = (r as any)?.max_kw;
                              const range = `${minKw} - ${maxKw}`;
                              const systemRaw = String((r as any)?.system_type ?? 'ON_GRID,OFF_GRID,HYBRID,ATTA_CHAKKI');
                              const systemPretty = systemRaw
                                .split(',')
                                .map(s => String(s || '').trim())
                                .filter(Boolean)
                                .join(', ');
                              return (
                                <tr key={String((r as any)?.id ?? idx)} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                                  <td className="px-6 py-4 font-bold text-slate-800">{range}</td>
                                  <td className="px-6 py-4 font-black text-slate-900">₹ {Number((r as any)?.price || 0).toLocaleString()}</td>
                                  <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-black border ${Number((r as any)?.applies_to_all || 0) === 1 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                                      {Number((r as any)?.applies_to_all || 0) === 1 ? 'YES' : 'NO'}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="text-xs font-bold text-slate-700">{systemPretty || '-'}</div>
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <button
                                      type="button"
                                      onClick={() => openEditMiscChargeRow(r)}
                                      className="p-2 border border-slate-200 rounded-lg text-primary hover:bg-primary/5"
                                      title="Edit"
                                      aria-label="Edit"
                                    >
                                      <Pencil size={16} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                            {miscChargesRows.length === 0 && (
                              <tr>
                                <td colSpan={5} className="px-6 py-10 text-center text-slate-500 font-semibold">No rows found.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : materialsSubView === 'materials' && !matSystemFilter ? (
                  <div className="p-10 text-center text-slate-500">
                    Please select a system type to view materials.
                  </div>
                ) : matLoading || templateLoading ? (
                  <div className="p-10 text-center text-slate-500">Loading materials...</div>
                ) : materialsSubView === 'materials' ? (
                  <div className="overflow-x-auto border border-slate-200/50 rounded-xl">
                    <table className="w-full text-sm">
                      <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Material Name</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Category</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">GST %</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Status</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-slate-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {materials
                          .filter(m => templateMaterialIds.includes(m.id))
                          .map(m => (
                            <tr key={m.id} className="hover:bg-primary/5 transition-all duration-150 border-l-4 border-transparent hover:border-primary">
                              <td className="px-4 py-4">
                                <div className="flex items-center">
                                  <div className="flex-shrink-0 h-8 w-8 bg-primary/10 rounded-lg flex items-center justify-center mr-3">
                                    <Box className="h-4 w-4 text-primary" />
                                  </div>
                                  <div>
                                    <div className="text-sm font-semibold text-slate-900">{m.name}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  {m.category}
                                </span>
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex items-center">
                                  <div className="text-sm font-semibold text-slate-700">{Number(m.gstPercent || 0)}%</div>
                                  <div className="ml-2 h-2 w-2 bg-green-400 rounded-full"></div>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${m.isActive
                                  ? 'bg-green-100 text-green-800 border border-green-200'
                                  : 'bg-red-100 text-red-800 border border-red-200'
                                  }`}>
                                  {m.isActive ? (
                                    <>
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Active
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="h-3 w-3 mr-1" />
                                      Inactive
                                    </>
                                  )}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => openViewMaterial(m)}
                                    className="inline-flex items-center px-3 py-1.5 border border-slate-300 shadow-sm text-xs font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/40 transition-all duration-150"
                                    title="View"
                                    aria-label="View"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => openEditMaterial(m)}
                                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-lg text-white bg-primary hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/40 transition-all duration-150"
                                    title="Edit"
                                    aria-label="Edit"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}

                        {!matLoading && templateMaterialIds.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-4 py-12 text-center">
                              <div className="flex flex-col items-center">
                                <Box className="h-12 w-12 text-slate-300 mb-3" />
                                <div className="text-sm font-medium text-slate-900 mb-1">
                                  No materials configured for this system type
                                </div>
                                <div className="text-sm text-slate-500">
                                  Try selecting a different system type.
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : materialsSubView === 'structures' ? (
                  <div className="overflow-x-auto border border-slate-200/50 rounded-xl">
                    <table className="w-full text-sm">
                      <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Structure Type</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">System Type</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Price</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-slate-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {structuresLoading ? (
                          <tr>
                            <td className="px-4 py-10 text-center text-slate-500" colSpan={4}>Loading structure types...</td>
                          </tr>
                        ) : structuresRows.length === 0 ? (
                          <tr>
                            <td className="px-4 py-10 text-center text-slate-500" colSpan={4}>No structure types found.</td>
                          </tr>
                        ) : (
                          structuresRows.map(r => (
                            <tr key={String((r as any)?.id ?? '')} className="hover:bg-primary/5 transition-all duration-150 border-l-4 border-transparent hover:border-primary">
                              <td className="px-4 py-4">
                                <div className="text-sm font-semibold text-slate-900">{structureLabel(r)}</div>
                              </td>
                              <td className="px-4 py-4">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                                  {String((r as any)?.system_type ?? 'ON_GRID,OFF_GRID,HYBRID,ATTA_CHAKKI').split(',').map((s: any) => String(s || '').trim()).filter(Boolean).join(', ')}
                                </span>
                              </td>
                              <td className="px-4 py-4 text-slate-700 font-semibold">
                                {(() => {
                                  const v = guessStructurePrice(r);
                                  return v == null || Number.isNaN(v) ? '—' : Number(v).toLocaleString('en-IN');
                                })()}
                              </td>
                              <td className="px-4 py-4 text-right">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => openEditStructureRow(r)}
                                    className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-primary hover:bg-primary/5"
                                    title="Edit"
                                    aria-label="Edit"
                                  >
                                    <Pencil size={16} />
                                  </button>
                                  <button
                                    onClick={() => deleteStructureRow(r)}
                                    className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-rose-700 hover:bg-rose-50"
                                    title="Delete"
                                    aria-label="Delete"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                    {structuresError && (
                      <div className="p-4 text-xs font-bold text-rose-700">{structuresError}</div>
                    )}
                  </div>
                ) : materialsSubView === 'street_lights' ? (
                  <div className="overflow-x-auto border border-slate-200/50 rounded-xl">
                    <table className="w-full text-xs">
                      <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                        <tr>
                          {streetLightsColumns.map(col => (
                            <th key={col} className="px-2 py-2 text-left text-[11px] font-bold text-slate-700 uppercase tracking-wider truncate">
                              {String(col).replaceAll('_', ' ').replaceAll('-', ' ')}
                            </th>
                          ))}
                          <th className="px-2 py-2 text-right text-[11px] font-bold text-slate-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {streetLightLoading ? (
                          <tr>
                            <td className="px-4 py-10 text-center text-slate-500" colSpan={Math.max(1, streetLightsColumns.length + 1)}>Loading...</td>
                          </tr>
                        ) : streetLightsRows.length === 0 ? (
                          <tr>
                            <td className="px-4 py-10 text-center text-slate-500" colSpan={Math.max(1, streetLightsColumns.length + 1)}>No street lights found.</td>
                          </tr>
                        ) : (
                          streetLightsRows.map((row, idx) => {
                            const hasId = String((row as any)?.id ?? '').trim().length > 0;
                            return (
                              <tr key={String((row as any)?.id ?? idx)} className="hover:bg-primary/5 transition-all duration-150 border-l-4 border-transparent hover:border-primary">
                                {streetLightsColumns.map(col => (
                                  <td key={col} className="px-2 py-2 text-slate-700 font-semibold truncate">
                                    {row?.[col] == null || row?.[col] === '' ? '—' : String(row[col])}
                                  </td>
                                ))}
                                <td className="px-2 py-2 text-right">
                                  <div className="inline-flex items-center justify-end gap-2">
                                    <button
                                      onClick={() => openEditStreetLightRow(row)}
                                      disabled={!hasId || streetLightLoading}
                                      className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-primary hover:bg-primary/5 disabled:opacity-30"
                                      title="Edit"
                                      aria-label="Edit"
                                    >
                                      <Pencil size={16} />
                                    </button>
                                    <button
                                      onClick={() => deleteStreetLightRow(row)}
                                      disabled={!hasId || streetLightLoading}
                                      className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-30"
                                      title="Delete"
                                      aria-label="Delete"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                    {streetLightError && (
                      <div className="p-4 text-xs font-bold text-rose-700">{streetLightError}</div>
                    )}
                  </div>
                ) : materialsSubView === 'water_heaters' ? (
                  <div className="overflow-x-auto border border-slate-200/50 rounded-xl">
                    <table className="w-full text-xs">
                      <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                        <tr>
                          {waterHeatersColumns.map(col => (
                            <th key={col} className="px-2 py-2 text-left text-[11px] font-bold text-slate-700 uppercase tracking-wider truncate">
                              {String(col).replaceAll('_', ' ').replaceAll('-', ' ')}
                            </th>
                          ))}
                          <th className="px-2 py-2 text-right text-[11px] font-bold text-slate-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {waterHeaterLoading ? (
                          <tr>
                            <td className="px-4 py-10 text-center text-slate-500" colSpan={Math.max(1, waterHeatersColumns.length + 1)}>Loading...</td>
                          </tr>
                        ) : waterHeatersRows.length === 0 ? (
                          <tr>
                            <td className="px-4 py-10 text-center text-slate-500" colSpan={Math.max(1, waterHeatersColumns.length + 1)}>No water heater records found.</td>
                          </tr>
                        ) : (
                          waterHeatersRows.map((row, idx) => {
                            const hasId = String((row as any)?.id ?? '').trim().length > 0;
                            return (
                              <tr key={String((row as any)?.id ?? idx)} className="hover:bg-primary/5 transition-all duration-150 border-l-4 border-transparent hover:border-primary">
                                {waterHeatersColumns.map(col => (
                                  <td key={col} className="px-2 py-2 text-slate-700 font-semibold truncate">
                                    {row?.[col] == null || row?.[col] === '' ? '—' : String(row[col])}
                                  </td>
                                ))}
                                <td className="px-2 py-2 text-right">
                                  <div className="inline-flex items-center justify-end gap-2">
                                    <button
                                      onClick={() => openEditWaterHeaterRow(row)}
                                      disabled={!hasId || waterHeaterLoading}
                                      className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-primary hover:bg-primary/5 disabled:opacity-30"
                                      title="Edit"
                                      aria-label="Edit"
                                    >
                                      <Pencil size={16} />
                                    </button>
                                    <button
                                      onClick={() => deleteWaterHeaterRow(row)}
                                      disabled={!hasId || waterHeaterLoading}
                                      className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-rose-700 hover:bg-rose-50 disabled:opacity-30"
                                      title="Delete"
                                      aria-label="Delete"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                    {waterHeaterError && (
                      <div className="p-4 text-xs font-bold text-rose-700">{waterHeaterError}</div>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200/50 rounded-xl">
                    <table className="w-full text-sm">
                      <thead className="bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Material Name</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Option</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Price (₹)</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Rate/W</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">System Type</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-slate-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {pricingOptionRows.map(r => {
                          const material = pricingMaterials.find(m => m.id === r.materialId) || null;
                          return (
                            <tr key={r.key} className="hover:bg-primary/5 transition-all duration-150 border-l-4 border-transparent hover:border-primary">
                              <td className="px-4 py-4">
                                <div className="flex items-center">
                                  <div className="flex-shrink-0 h-8 w-8 bg-primary/10 rounded-lg flex items-center justify-center mr-3">
                                    <Box className="h-4 w-4 text-primary" />
                                  </div>
                                  <div>
                                    <div className="text-sm font-semibold text-slate-900">{r.materialName}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="text-sm font-semibold text-slate-900">{r.optionName || '—'}</div>
                              </td>
                              <td className="px-4 py-4 text-slate-700 font-semibold">{r.price == null ? '—' : Number(r.price).toLocaleString('en-IN')}</td>
                              <td className="px-4 py-4 text-slate-700 font-semibold">{r.ratePerWatt == null ? '—' : Number(r.ratePerWatt).toLocaleString('en-IN')}</td>
                              <td className="px-4 py-4">
                                <div className="text-sm font-semibold text-slate-700">{r.systemText || '—'}</div>
                              </td>
                              <td className="px-4 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => openEditPricingGroup(r as any)}
                                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-lg text-white bg-primary hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/40 transition-all duration-150"
                                    disabled={matLoading}
                                    title="Edit"
                                    aria-label="Edit"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (!material) return;
                                      openViewMaterial(material);
                                    }}
                                    className="inline-flex items-center px-3 py-1.5 border border-slate-300 shadow-sm text-xs font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/40 transition-all duration-150"
                                    title="View"
                                    aria-label="View"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {pricingOptionRows.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-4 py-12 text-center">
                              <div className="flex flex-col items-center">
                                <Box className="h-12 w-12 text-slate-300 mb-3" />
                                <div className="text-sm font-medium text-slate-900 mb-1">No options found</div>
                                <div className="text-sm text-slate-500">This material has no option pricing configured.</div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {(showViewMat || showEditMat) && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                  className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
                  onClick={() => {
                    setShowViewMat(false);
                    setShowEditMat(false);
                    setSelectedMat(null);
                  }}
                />
                <div className="relative w-full max-w-3xl max-h-[90vh] bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-slate-50/80 to-white/70 flex items-center justify-between">
                    <h3 className="font-black text-slate-900 tracking-tight">{showEditMat ? 'Edit Material' : 'Material Details'}</h3>
                    <button
                      onClick={() => {
                        setShowViewMat(false);
                        setShowEditMat(false);
                        setSelectedMat(null);
                      }}
                      className="text-slate-500 hover:text-slate-800 font-black transition-colors"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-auto">
                    <div className="p-6 space-y-5">
                      {selectedMat && !showEditMat && (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-6">
                            <div className="min-w-[220px]">
                              <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Name</div>
                              <div className="mt-1 text-sm font-black text-slate-900">{selectedMat.name}</div>
                            </div>
                            <div className="min-w-[220px]">
                              <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Category</div>
                              <div className="mt-1 text-sm font-black text-slate-900">{selectedMat.category}</div>
                            </div>
                            <div className="min-w-[120px] text-right">
                              <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">GST%</div>
                              <div className="mt-1 text-sm font-black text-slate-900">{Number(selectedMat.gstPercent || 0)}%</div>
                            </div>
                          </div>

                          <div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Options</div>
                            <div className="mt-3 space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="text-xs font-bold text-slate-600">Option pricing</div>
                              </div>

                              {materialOptions.filter(o => o.materialId === selectedMat.id).length > 0 ? (
                                <div className="border border-slate-200/70 rounded-xl bg-white overflow-hidden">
                                  <div className="max-h-[420px] overflow-auto">
                                    <table className="w-full text-xs">
                                      <thead className="bg-slate-50 border-b border-slate-200/70 sticky top-0 z-10">
                                        <tr>
                                          <th className="px-3 py-2 text-left font-black text-slate-600">Name</th>
                                          <th className="px-3 py-2 text-left font-black text-slate-600">Price (₹)</th>
                                          <th className="px-3 py-2 text-left font-black text-slate-600">Rate/W</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {materialOptions
                                          .filter(o => o.materialId === selectedMat.id)
                                          .map(o => (
                                            <tr key={o.id} className="hover:bg-primary/5">
                                              <td className="px-3 py-2 font-bold text-slate-900">{o.name}</td>
                                              <td className="px-3 py-2 text-slate-700">{o.price == null ? '—' : Number(o.price).toLocaleString('en-IN')}</td>
                                              <td className="px-3 py-2 text-slate-700">{o.ratePerWatt == null ? '—' : Number(o.ratePerWatt).toLocaleString('en-IN')}</td>
                                            </tr>
                                          ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              ) : (
                                <div className="border border-dashed border-slate-200 rounded-xl p-4 bg-slate-50/60">
                                  <div className="text-sm font-bold text-slate-800">No options found.</div>
                                  <div className="text-xs text-slate-500 mt-1">This material has no option records in the database. A default option will be auto-created on refresh.</div>
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {selectedMat && showEditMat && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="md:col-span-2">
                            <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Material</div>
                            <div className="mt-1 text-sm font-black text-slate-900">{selectedMat.name} <span className="text-slate-400 font-black">•</span> {selectedMat.category}</div>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">GST %</label>
                            <input type="number" value={editMatGst} onChange={(e) => setEditMatGst(Number(e.target.value))} className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-primary/40" />
                          </div>
                          <div className="flex items-end">
                            <div className="flex items-center gap-2">
                              <input type="checkbox" checked={editMatActive} onChange={(e) => setEditMatActive(e.target.checked)} />
                              <span className="text-sm text-slate-700 font-bold">Active</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end gap-3 border-t border-slate-200/70 bg-white/70 shrink-0">
                    <button
                      onClick={() => {
                        setShowViewMat(false);
                        setShowEditMat(false);
                        setSelectedMat(null);
                      }}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-black hover:bg-slate-50"
                    >
                      Close
                    </button>
                    {showEditMat && (
                      <button
                        onClick={saveMaterialEdits}
                        disabled={matLoading}
                        className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl text-sm font-black shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                      >
                        Save
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {showEditPricing && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setShowEditPricing(false)} />
                <div className="relative w-full max-w-lg bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
                  <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50/80 to-white/70 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-black text-slate-900">Edit Pricing</div>
                      <div className="text-xs text-slate-500 font-semibold">{pricingEditMaterialName} • {pricingEditOptionName}</div>
                    </div>
                    <button onClick={() => setShowEditPricing(false)} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
                  </div>

                  <div className="p-6 space-y-4">
                    {(templateError || matError) && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {templateError || matError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Price (₹)</label>
                        <input
                          type="number"
                          value={pricingEditPriceDraft}
                          onChange={(e) => setPricingEditPriceDraft(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
                          placeholder="optional"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Rate/W</label>
                        <input
                          type="number"
                          value={pricingEditRateDraft}
                          onChange={(e) => setPricingEditRateDraft(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
                          placeholder="optional"
                        />
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 font-semibold">
                      This will update {pricingEditOptionIds.length} option record(s) that match this merged row.
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end gap-3">
                    <button
                      onClick={() => setShowEditPricing(false)}
                      className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                      disabled={matLoading}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={savePricingEdits}
                      disabled={matLoading}
                      className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-black shadow-sm hover:bg-slate-900 hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'leads':
        return (
          <div className="tech-card overflow-hidden">
            <div className="p-6 border-b border-white/5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <h2 className="text-xl font-bold uppercase tracking-tight">Leads & CRM Overview</h2>
              <button className="primary-btn flex items-center gap-2 px-4 py-2 text-sm font-bold">
                <Plus size={18} /> Add New Lead
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-light-gray font-black uppercase tracking-widest text-[10px] border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Lead Name</th>
                    <th className="px-6 py-4">Source</th>
                    <th className="px-6 py-4">City</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {leads.map(lead => (
                    <tr key={lead.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-white">{lead.name}</div>
                        <div className="text-[10px] text-light-gray font-bold uppercase tracking-widest">{lead.phone}</div>
                      </td>
                      <td className="px-6 py-4 text-white/70 font-medium">{lead.source}</td>
                      <td className="px-6 py-4 text-white/70">{lead.city}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${lead.status === 'NEW'
                          ? 'bg-electric-blue/15 text-white border-white/10'
                          : 'bg-emerald-500/15 text-emerald-200 border-emerald-500/20'
                          }`}>{lead.status}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="px-3 py-2 border border-white/10 rounded-xl text-xs font-black text-electric-blue hover:bg-white/5 transition-colors">Convert</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'employees':
        return (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="grid grid-cols-1 lg:grid-cols-3 items-center gap-4">
                <div className="flex justify-start">
                  <h2 className="text-xl font-bold text-slate-800">Employee Management</h2>
                </div>

                <div className="flex justify-center">
                  <div className="relative w-full max-w-xl">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search employees..."
                      value={empSearch}
                      onChange={(e) => setEmpSearch(String(e.target.value || ''))}
                      className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button onClick={() => setShowCreateEmp(true)} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-primary/90">
                    Create User
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">State</label>
                  <select
                    value={empFilterState}
                    onChange={(e) => {
                      const next = String(e.target.value || 'ALL');
                      setEmpFilterState(next);
                      setEmpFilterCity('ALL');
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="ALL">All</option>
                    {availableEmployeeStates.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">City</label>
                  <select
                    value={empFilterCity}
                    onChange={(e) => setEmpFilterCity(String(e.target.value || 'ALL'))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="ALL">All</option>
                    {availableEmployeeCitiesForState.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Role</label>
                  <select
                    value={empFilterRole}
                    onChange={(e) => setEmpFilterRole((e.target.value as any) || 'ALL')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="ALL">All</option>
                    {Object.values(UserRole).map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {empError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                {empError}
              </div>
            )}

            {showCreateEmp && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowCreateEmp(false)} />
                <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh]">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">Create User</h3>
                    <button onClick={() => setShowCreateEmp(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
                  </div>
                  <div className="flex flex-col max-h-[calc(90vh-80px)]">
                    <div className="p-6 overflow-y-auto">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Name</label>
                          <input value={newEmpName} onChange={(e) => setNewEmpName(e.target.value)} className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email</label>
                          <input value={newEmpEmail} onChange={(e) => setNewEmpEmail(e.target.value)} className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password</label>
                          <div className="relative">
                            <input
                              type={showNewEmpPassword ? 'text' : 'password'}
                              value={newEmpPassword}
                              onChange={(e) => setNewEmpPassword(e.target.value)}
                              className="w-full px-3 py-1.5 pr-10 border border-slate-200 rounded-lg text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewEmpPassword(v => !v)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                              aria-label={showNewEmpPassword ? 'Hide password' : 'Show password'}
                            >
                              {showNewEmpPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Mobile</label>
                          <input
                            value={newEmpMobile}
                            onChange={(e) => setNewEmpMobile(normalizeMobile10(e.target.value))}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                            inputMode="numeric"
                            pattern="\d{10}"
                            maxLength={10}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">State</label>
                          <div ref={newEmpStateRef} className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                setNewEmpStateOpen(v => !v);
                                setNewEmpCityOpen(false);
                                setNewEmpTeamOpen(false);
                              }}
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white flex items-center justify-between"
                            >
                              <span className="truncate text-slate-700 font-semibold">
                                {newEmpStates.length ? `${newEmpStates.length} selected` : 'Select State'}
                              </span>
                              <ChevronDown size={16} className="text-slate-400" />
                            </button>
                            {newEmpStateOpen && (
                              <div className="absolute z-50 mt-1 w-full border border-slate-200 rounded-lg bg-white shadow-lg">
                                <div className="max-h-56 overflow-auto p-2 space-y-1">
                                  {availableStates.map(s => {
                                    const checked = newEmpStates.includes(s);
                                    return (
                                      <label key={s} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => {
                                            const next = toggleInList(newEmpStates, s);
                                            setNewEmpStates(next);
                                            setNewEmpState(next[0] || '');
                                            const allowedCities = new Set(activeLocations.filter(l => next.includes(l.state)).map(l => l.city));
                                            const nextCities = newEmpCities.filter(c => allowedCities.has(c));
                                            setNewEmpCities(nextCities);
                                            setNewEmpCity(nextCities[0] || '');
                                            setNewEmpTeamId('');
                                            setNewEmpTeamIds([]);
                                          }}
                                        />
                                        <span>{s}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">City</label>
                          <div ref={newEmpCityRef} className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                if (!availableCitiesForNew.length) return;
                                setNewEmpCityOpen(v => !v);
                                setNewEmpStateOpen(false);
                                setNewEmpTeamOpen(false);
                              }}
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white flex items-center justify-between disabled:bg-slate-50"
                              disabled={!availableCitiesForNew.length}
                            >
                              <span className="truncate text-slate-700 font-semibold">
                                {newEmpCities.length ? `${newEmpCities.length} selected` : 'Select City'}
                              </span>
                              <ChevronDown size={16} className="text-slate-400" />
                            </button>
                            {newEmpCityOpen && (
                              <div className="absolute z-50 mt-1 w-full border border-slate-200 rounded-lg bg-white shadow-lg">
                                <div className="max-h-56 overflow-auto p-2 space-y-1">
                                  {availableCitiesForNew.map(c => {
                                    const checked = newEmpCities.includes(c);
                                    return (
                                      <label key={c} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => {
                                            const next = toggleInList(newEmpCities, c);
                                            setNewEmpCities(next);
                                            setNewEmpCity(next[0] || '');
                                            setNewEmpTeamId('');
                                            setNewEmpTeamIds([]);
                                          }}
                                        />
                                        <span>{c}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Team</label>
                          <div ref={newEmpTeamRef} className="relative">
                            <button
                              type="button"
                              onClick={() => {
                                if (!availableTeamsForNew.length) return;
                                setNewEmpTeamOpen(v => !v);
                                setNewEmpStateOpen(false);
                                setNewEmpCityOpen(false);
                              }}
                              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white flex items-center justify-between disabled:bg-slate-50"
                              disabled={!availableTeamsForNew.length}
                            >
                              <span className="truncate text-slate-700 font-semibold">
                                {newEmpTeamIds.length ? `${newEmpTeamIds.length} selected` : 'Select Team'}
                              </span>
                              <ChevronDown size={16} className="text-slate-400" />
                            </button>
                            {newEmpTeamOpen && (
                              <div className="absolute z-50 mt-1 w-full border border-slate-200 rounded-lg bg-white shadow-lg">
                                <div className="max-h-56 overflow-auto p-2 space-y-1">
                                  {availableTeamsForNew.map(t => {
                                    const checked = newEmpTeamIds.includes(t.id);
                                    return (
                                      <label key={t.id} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => {
                                            const next = toggleInList(newEmpTeamIds, t.id);
                                            setNewEmpTeamIds(next);
                                            setNewEmpTeamId(next[0] || '');
                                          }}
                                        />
                                        <span>{t.name}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1">Teams come from Teams master. One city can have multiple teams.</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-6 pt-0 flex items-center justify-end gap-3">
                      <button onClick={() => setShowCreateEmp(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold">Cancel</button>
                      <button onClick={createEmployee} disabled={empLoading} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-primary/90">Create</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="sticky top-0 bg-white border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="pb-3 pr-4 pl-6 pt-4">Name</th>
                    <th className="pb-3 px-4 pt-4">Role</th>
                    <th className="pb-3 px-4 pt-4">State</th>
                    <th className="pb-3 px-4 pt-4">City</th>
                    <th className="pb-3 px-4 pt-4">Mobile</th>
                    <th className="pb-3 px-4 pt-4">Category</th>
                    <th className="pb-3 px-4 pt-4">Status</th>
                    <th className="pb-3 pl-4 pr-6 pt-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.map((emp, idx) => (
                    <tr key={emp.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                      <td className="py-4 pr-4 pl-6">
                        <div className="font-bold text-slate-800">{emp.name}</div>
                      </td>
                      <td className="py-4 px-4 text-slate-600 font-bold">{emp.role}</td>
                      <td className="py-4 px-4 text-slate-600">{emp.state || '-'}</td>
                      <td className="py-4 px-4 text-slate-600">{emp.city || '-'}</td>
                      <td className="py-4 px-4 text-slate-600">{emp.mobile || '-'}</td>
                      <td className="py-4 px-4 text-slate-600">{emp.category || '-'}</td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-bold ${emp.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {emp.status}
                        </span>
                      </td>
                      <td className="py-4 pl-4 pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openViewEmployee(emp)} className="p-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50" title="View" aria-label="View">
                            <Eye size={16} />
                          </button>
                          <button onClick={() => openEditEmployee(emp)} className="p-2 border border-slate-200 rounded-lg text-primary hover:bg-primary/5" title="Edit" aria-label="Edit">
                            <Pencil size={16} />
                          </button>
                          <button onClick={() => deleteEmployee(emp.id)} disabled={empLoading} className="p-2 text-red-300 hover:text-red-500 disabled:opacity-30" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!empLoading && filteredEmployees.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-6 py-10 text-center text-slate-400">
                        No users found in database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {showViewEmp && selectedEmp && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowViewEmp(false)} />
                <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all duration-300 scale-100">
                  {/* Header with gradient */}
                  <div className="bg-[#1A1F2E] p-8 text-white">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                          <User size={32} className="text-white" />
                        </div>
                        <div>
                          <h3 className="text-2xl font-bold">{selectedEmp.name}</h3>
                          <p className="text-indigo-100 text-sm mt-1">{selectedEmp.role}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowViewEmp(false)}
                        className="text-white/80 hover:text-white hover:bg-white/20 rounded-full p-2 transition-all duration-200"
                      >
                        <XCircle size={24} />
                      </button>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Contact Info */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contact Information</h4>

                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                          <Mail className="text-slate-400" size={18} />
                          <div className="flex-1">
                            <p className="text-xs text-slate-500">Email</p>
                            <p className="text-sm font-semibold text-slate-800">{selectedEmp.email || 'Not provided'}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                          <PhoneCall className="text-slate-400" size={18} />
                          <div className="flex-1">
                            <p className="text-xs text-slate-500">Mobile</p>
                            <p className="text-sm font-semibold text-slate-800">{selectedEmp.mobile || 'Not provided'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Location & Role Info */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Location & Role</h4>

                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                          <MapPin className="text-slate-400" size={18} />
                          <div className="flex-1">
                            <p className="text-xs text-slate-500">Location</p>
                            <p className="text-sm font-semibold text-slate-800">
                              {selectedEmp.city && selectedEmp.state
                                ? `${selectedEmp.city}, ${selectedEmp.state}`
                                : selectedEmp.city || selectedEmp.state || 'Not specified'
                              }
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                          <Briefcase className="text-slate-400" size={18} />
                          <div className="flex-1">
                            <p className="text-xs text-slate-500">Category</p>
                            <p className="text-sm font-semibold text-slate-800">{selectedEmp.category || 'Not assigned'}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="mt-8 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Shield className="text-slate-400" size={18} />
                        <div>
                          <p className="text-xs text-slate-500">Account Status</p>
                          <div className="mt-1">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${selectedEmp.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                              : 'bg-red-100 text-red-700 border border-red-200'
                              }`}>
                              {selectedEmp.status === 'ACTIVE' ? (
                                <CheckCircle size={12} />
                              ) : (
                                <XCircle size={12} />
                              )}
                              {selectedEmp.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showEditEmp && selectedEmp && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowEditEmp(false)} />
                <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">Edit Employee</h3>
                    <button onClick={() => setShowEditEmp(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
                  </div>
                  <div className="p-6 overflow-y-auto flex-1 min-h-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Name</label>
                        <input value={editEmpName} onChange={(e) => setEditEmpName(e.target.value)} className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email (optional)</label>
                        <input value={editEmpEmail} onChange={(e) => setEditEmpEmail(e.target.value)} className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Mobile</label>
                        <input
                          value={editEmpMobile}
                          onChange={(e) => setEditEmpMobile(normalizeMobile10(e.target.value))}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                          inputMode="numeric"
                          pattern="\d{10}"
                          maxLength={10}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label>
                        <select value={editEmpStatus} onChange={(e) => setEditEmpStatus(e.target.value as any)} className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm">
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">State</label>
                        <div ref={editEmpStateRef} className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setEditEmpStateOpen(v => !v);
                              setEditEmpCityOpen(false);
                              setEditEmpTeamOpen(false);
                            }}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white flex items-center justify-between"
                          >
                            <span className="truncate text-slate-700 font-semibold">
                              {editEmpStates.length ? `${editEmpStates.length} selected` : 'Select State'}
                            </span>
                            <ChevronDown size={16} className="text-slate-400" />
                          </button>
                          {editEmpStateOpen && (
                            <div className="absolute z-50 mt-1 w-full border border-slate-200 rounded-lg bg-white shadow-lg">
                              <div className="max-h-56 overflow-auto p-2 space-y-1">
                                {availableStates.map(s => {
                                  const checked = editEmpStates.includes(s);
                                  return (
                                    <label key={s} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => {
                                          const next = toggleInList(editEmpStates, s);
                                          setEditEmpStates(next);
                                          setEditEmpState(next[0] || '');
                                          const allowedCities = new Set(activeLocations.filter(l => next.includes(l.state)).map(l => l.city));
                                          const nextCities = editEmpCities.filter(c => allowedCities.has(c));
                                          setEditEmpCities(nextCities);
                                          setEditEmpCity(nextCities[0] || '');
                                          setEditEmpTeamIds([]);
                                        }}
                                      />
                                      <span>{s}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">City</label>
                        <div ref={editEmpCityRef} className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              if (!availableCitiesForEditMulti.length) return;
                              setEditEmpCityOpen(v => !v);
                              setEditEmpStateOpen(false);
                              setEditEmpTeamOpen(false);
                            }}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white flex items-center justify-between disabled:bg-slate-50"
                            disabled={!availableCitiesForEditMulti.length}
                          >
                            <span className="truncate text-slate-700 font-semibold">
                              {editEmpCities.length ? `${editEmpCities.length} selected` : 'Select City'}
                            </span>
                            <ChevronDown size={16} className="text-slate-400" />
                          </button>
                          {editEmpCityOpen && (
                            <div className="absolute z-50 mt-1 w-full border border-slate-200 rounded-lg bg-white shadow-lg">
                              <div className="max-h-56 overflow-auto p-2 space-y-1">
                                {availableCitiesForEditMulti.map(c => {
                                  const checked = editEmpCities.includes(c);
                                  return (
                                    <label key={c} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => {
                                          const next = toggleInList(editEmpCities, c);
                                          setEditEmpCities(next);
                                          setEditEmpCity(next[0] || '');
                                          setEditEmpTeamIds([]);
                                        }}
                                      />
                                      <span>{c}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Teams</label>
                        <div ref={editEmpTeamRef} className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              if (!availableTeamsForEdit.length) return;
                              setEditEmpTeamOpen(v => !v);
                              setEditEmpStateOpen(false);
                              setEditEmpCityOpen(false);
                            }}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm bg-white flex items-center justify-between disabled:bg-slate-50"
                            disabled={!availableTeamsForEdit.length}
                          >
                            <span className="truncate text-slate-700 font-semibold">
                              {editEmpTeamIds.length ? `${editEmpTeamIds.length} selected` : 'Select Teams'}
                            </span>
                            <ChevronDown size={16} className="text-slate-400" />
                          </button>
                          {editEmpTeamOpen && (
                            <div className="absolute z-50 mt-1 w-full border border-slate-200 rounded-lg bg-white shadow-lg">
                              <div className="max-h-56 overflow-auto p-2 space-y-1">
                                {availableTeamsForEdit.map(t => {
                                  const checked = editEmpTeamIds.includes(t.id);
                                  return (
                                    <label key={t.id} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => setEditEmpTeamIds(toggleInList(editEmpTeamIds, t.id))}
                                      />
                                      <span>{t.name}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="sm:col-span-2 lg:col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Reset Password (optional)</label>
                        <div className="flex items-center gap-2">
                          <input
                            type={showEditEmpPassword ? 'text' : 'password'}
                            value={editEmpPassword}
                            onChange={(e) => setEditEmpPassword(e.target.value)}
                            placeholder="New password"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setShowEditEmpPassword(v => !v)}
                            className="px-3 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                            title={showEditEmpPassword ? 'Hide' : 'Show'}
                            aria-label={showEditEmpPassword ? 'Hide' : 'Show'}
                          >
                            {showEditEmpPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type={showEditEmpPassword ? 'text' : 'password'}
                            value={editEmpPasswordConfirm}
                            onChange={(e) => setEditEmpPasswordConfirm(e.target.value)}
                            placeholder="Confirm password"
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                          />
                          <button
                            type="button"
                            onClick={resetEmployeePassword}
                            disabled={editEmpPasswordLoading}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold disabled:opacity-50"
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 pt-0 flex justify-end gap-3 shrink-0">
                    <button onClick={() => setShowEditEmp(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold">Cancel</button>
                    <button onClick={saveEmployeeEdits} disabled={empLoading} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold disabled:opacity-50">Save</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'mapping':
        return (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="grid grid-cols-1 lg:grid-cols-3 items-center gap-4">
                <div className="flex justify-start">
                  <h2 className="text-xl font-bold text-slate-800">City & State Master</h2>
                </div>

                <div className="flex justify-center">
                  <div className="relative w-full max-w-xl">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search..."
                      value={locSearch}
                      onChange={(e) => setLocSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => {
                      if (showAssignTeamEmployees) {
                        setShowAssignTeamEmployees(false);
                        setShowAssignTeamForm(false);
                        setAssignTeamEmp(null);
                        setAssignTeamError('');
                        return;
                      }
                      openAssignTeamEmployeesModal();
                    }}
                    className="px-4 py-2 border border-slate-200 bg-white text-slate-800 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-50"
                  >
                    <Users size={18} /> Assign Team
                  </button>
                  <button onClick={() => setShowAddLocation(true)} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-primary/90">
                    <Plus size={18} /> Add City/State
                  </button>
                </div>
              </div>
            </div>

            {locError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                {locError}
              </div>
            )}

            {!showAssignTeamEmployees && (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <div />
                  <div />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white text-slate-500 font-bold uppercase tracking-widest text-[10px] border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4">State</th>
                        <th className="px-6 py-4">City</th>
                        <th className="px-6 py-4">Team</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLocations.map(l => (
                        <tr key={l.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4 text-slate-700 font-bold">{l.state}</td>
                          <td className="px-6 py-4 text-slate-700">{l.city}</td>
                          <td className="px-6 py-4 text-slate-700">
                            {(
                              (l.teamName ? String(l.teamName) : '') ||
                              teams
                                .filter(t => t.isActive)
                                .filter(t => String(t.city || '') === String(l.city || ''))
                                .filter(t => !t.state || String(t.state || '') === String(l.state || ''))
                                .map(t => t.name)
                                .join(', ') ||
                              '—'
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${l.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {l.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => openEditLocation(l)} disabled={locLoading} className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white text-primary hover:bg-primary/5 disabled:opacity-30" title="Edit" aria-label="Edit">
                              <Pencil size={16} />
                            </button>
                            <button onClick={() => deleteLocation(l.id)} disabled={locLoading} className="p-2 text-red-300 hover:text-red-500 disabled:opacity-30" title="Delete">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}

                      {!locLoading && locations.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                            No locations added yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {showAssignTeamEmployees && (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-800">Assign Team</h3>
                    <div className="text-xs font-bold text-slate-400">Select an employee and assign city/state/role/team.</div>
                  </div>
                  <button
                    onClick={() => {
                      setShowAssignTeamEmployees(false);
                      setShowAssignTeamForm(false);
                      setAssignTeamEmp(null);
                      setAssignTeamError('');
                    }}
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>

                {assignTeamError && (
                  <div className="px-6 pt-6">
                    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                      {assignTeamError}
                    </div>
                  </div>
                )}

                <div className="p-6 pt-4">
                  <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-white text-slate-500 font-bold uppercase tracking-widest text-[10px] border-b border-slate-100">
                        <tr>
                          <th className="px-6 py-4">Name</th>
                          <th className="px-6 py-4">Role</th>
                          <th className="px-6 py-4">City</th>
                          <th className="px-6 py-4">State</th>
                          <th className="px-6 py-4">Teams</th>
                          <th className="px-6 py-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(employees || []).map(emp => {
                          const ids = Array.isArray((emp as any)?.teamIds) ? (emp as any).teamIds.map((x: any) => String(x || '')).filter(Boolean) : [];
                          const teamLabel = ids
                            .map((id: string) => teams.find(t => t.id === id)?.name)
                            .filter(Boolean)
                            .join(', ');
                          return (
                            <tr key={emp.id} className="hover:bg-slate-50">
                              <td className="px-6 py-4 text-slate-800 font-bold">{emp.name}</td>
                              <td className="px-6 py-4 text-slate-700">{String((emp as any)?.role || '')}</td>
                              <td className="px-6 py-4 text-slate-700">{String((emp as any)?.city || emp.cities?.[0] || '')}</td>
                              <td className="px-6 py-4 text-slate-700">{String((emp as any)?.state || emp.states?.[0] || '')}</td>
                              <td className="px-6 py-4 text-slate-700">{teamLabel || '—'}</td>
                              <td className="px-6 py-4 text-right">
                                <div className="inline-flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => openAssignTeamViewForEmployee(emp)}
                                    className="p-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                                    title="View"
                                    aria-label="View"
                                  >
                                    <Eye size={16} />
                                  </button>
                                  <button
                                    onClick={() => openAssignTeamFormForEmployee(emp)}
                                    className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-bold hover:bg-primary/90"
                                  >
                                    Assign
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {!empLoading && (!employees || employees.length === 0) && (
                          <tr>
                            <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                              No employees found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {showAssignTeamEmpView && assignTeamEmpView && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                  className="absolute inset-0 bg-slate-900/50"
                  onClick={() => {
                    setShowAssignTeamEmpView(false);
                    setAssignTeamEmpView(null);
                  }}
                />
                <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800">Employee Assignment</h3>
                      <div className="text-xs font-bold text-slate-400">{assignTeamEmpView.name}</div>
                    </div>
                    <button
                      onClick={() => {
                        setShowAssignTeamEmpView(false);
                        setAssignTeamEmpView(null);
                      }}
                      className="text-slate-400 hover:text-slate-700 font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Role</div>
                      <div className="mt-1 font-bold text-slate-800">{String((assignTeamEmpView as any)?.role || '') || '—'}</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Status</div>
                      <div className="mt-1 font-bold text-slate-800">{String((assignTeamEmpView as any)?.status || '') || '—'}</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">State</div>
                      <div className="mt-1 font-bold text-slate-800">{String((assignTeamEmpView as any)?.state || (assignTeamEmpView as any)?.states?.[0] || '') || '—'}</div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">City</div>
                      <div className="mt-1 font-bold text-slate-800">{String((assignTeamEmpView as any)?.city || (assignTeamEmpView as any)?.cities?.[0] || '') || '—'}</div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Teams</div>
                      <div className="mt-1 font-bold text-slate-800">
                        {(
                          (Array.isArray((assignTeamEmpView as any)?.teamIds) ? (assignTeamEmpView as any).teamIds : [])
                            .map((id: any) => String(id || '').trim())
                            .filter(Boolean)
                            .map((id: string) => teams.find(t => t.id === id)?.name || id)
                            .filter(Boolean)
                            .join(', ')
                        ) || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end">
                    <button
                      onClick={() => {
                        setShowAssignTeamEmpView(false);
                        setAssignTeamEmpView(null);
                      }}
                      className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showAssignTeamForm && assignTeamEmp && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                  className="absolute inset-0 bg-slate-900/50"
                  onClick={() => {
                    setShowAssignTeamForm(false);
                    setAssignTeamEmp(null);
                    setAssignTeamError('');
                  }}
                />
                <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800">Assign Details</h3>
                      <div className="text-xs font-bold text-slate-400">{assignTeamEmp.name}</div>
                    </div>
                    <button
                      onClick={() => {
                        setShowAssignTeamForm(false);
                        setAssignTeamEmp(null);
                        setAssignTeamError('');
                      }}
                      className="text-slate-400 hover:text-slate-700 font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="p-6 space-y-4">
                    {assignTeamError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {assignTeamError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">State</label>
                        <div className="border border-slate-200 rounded-lg p-3 bg-white max-h-56 overflow-auto space-y-2">
                          {availableStates.map(s => {
                            const checked = assignTeamStates.includes(s);
                            return (
                              <label key={s} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const next = toggleInList(assignTeamStates, s);
                                    setAssignTeamStates(next);
                                    const allowedCities = new Set(activeLocations.filter(l => next.includes(l.state)).map(l => l.city));
                                    const nextCities = assignTeamCities.filter(c => allowedCities.has(c));
                                    setAssignTeamCities(nextCities);
                                    setAssignTeamTeamIds([]);
                                  }}
                                />
                                <span>{s}</span>
                              </label>
                            );
                          })}
                          {!availableStates.length && (
                            <div className="text-sm text-slate-400">No states available.</div>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">City</label>
                        <div className="border border-slate-200 rounded-lg p-3 bg-white max-h-56 overflow-auto space-y-2">
                          {availableCitiesForAssignTeamMulti.map(c => {
                            const checked = assignTeamCities.includes(c);
                            return (
                              <label key={c} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const next = toggleInList(assignTeamCities, c);
                                    setAssignTeamCities(next);
                                    setAssignTeamTeamIds([]);
                                  }}
                                />
                                <span>{c}</span>
                              </label>
                            );
                          })}
                          {!availableCitiesForAssignTeamMulti.length && (
                            <div className="text-sm text-slate-400">Select state(s) first.</div>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Role</label>
                        <select
                          value={assignTeamRole}
                          onChange={(e) => setAssignTeamRole(e.target.value as UserRole)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                        >
                          {Object.values(UserRole).map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Agent Category</label>
                        <select
                          value={assignTeamCategory}
                          onChange={(e) => setAssignTeamCategory(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                          disabled={assignTeamRole !== UserRole.AGENT}
                        >
                          {['Agent-1', 'Agent-2', 'Agent-3', 'Agent-4', 'Agent-5', 'Agent-6'].map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Teams</label>
                      <div className="border border-slate-200 rounded-lg p-3 bg-white max-h-56 overflow-auto space-y-2">
                        {(teams || [])
                          .filter(t => t.isActive)
                          .filter(t => (assignTeamCities.length ? assignTeamCities.includes(String(t.city || '')) : true))
                          .filter(t => (assignTeamStates.length ? assignTeamStates.includes(String(t.state || '')) : true))
                          .map(t => {
                            const checked = assignTeamTeamIds.includes(t.id);
                            return (
                              <label key={t.id} className="flex items-center gap-2 text-sm text-slate-700 font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => setAssignTeamTeamIds(prev => (prev.includes(t.id) ? prev.filter(x => x !== t.id) : [...prev, t.id]))}
                                />
                                <span className="truncate">{t.name}</span>
                              </label>
                            );
                          })}
                        {teams.filter(t => t.isActive).length === 0 && (
                          <div className="text-sm text-slate-400">No teams available.</div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end gap-3">
                    <button
                      onClick={() => {
                        setShowAssignTeamForm(false);
                        setAssignTeamEmp(null);
                        setAssignTeamError('');
                      }}
                      className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={saveAssignedTeam}
                      disabled={assignTeamSaving}
                      className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!showAssignTeamEmployees && showAddLocation && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowAddLocation(false)} />
                <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">Add City/State</h3>
                    <button onClick={() => setShowAddLocation(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
                  </div>
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">State</label>
                      <input value={locState} onChange={(e) => setLocState(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">City</label>
                      <input value={locCity} onChange={(e) => setLocCity(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Team Name</label>
                      <input value={locTeamName} onChange={(e) => setLocTeamName(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg" />
                    </div>
                  </div>
                  <div className="p-6 pt-0 flex justify-end gap-3">
                    <button onClick={() => setShowAddLocation(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold">Cancel</button>
                    <button onClick={createLocation} disabled={locLoading} className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-primary/90">Add</button>
                  </div>
                </div>
              </div>
            )}

            {!showAssignTeamEmployees && showEditLocation && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowEditLocation(false)} />
                <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">Edit City/State</h3>
                    <button onClick={() => setShowEditLocation(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
                  </div>
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">State</label>
                      <input value={editLocState} onChange={(e) => setEditLocState(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">City</label>
                      <input value={editLocCity} onChange={(e) => setEditLocCity(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Team Name</label>
                      <input value={editLocTeamName} onChange={(e) => setEditLocTeamName(e.target.value)} className="w-full px-4 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label>
                      <select value={editLocActive ? 'ACTIVE' : 'INACTIVE'} onChange={(e) => setEditLocActive(e.target.value === 'ACTIVE')} className="w-full px-4 py-2 border border-slate-200 rounded-lg">
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                      </select>
                    </div>
                  </div>
                  <div className="p-6 pt-0 flex justify-end gap-3">
                    <button onClick={() => setShowEditLocation(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold">Cancel</button>
                    <button onClick={saveLocationEdits} disabled={locLoading} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold disabled:opacity-50">Save</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'workflow':
        return (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Workflow</h2>
                <p className="text-sm text-slate-400">Assign tasks to agents per project</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl">
                  <Filter size={16} className="text-slate-400" />
                  <select
                    value={workflowProjectId}
                    onChange={(e) => setWorkflowProjectId(e.target.value)}
                    className="text-sm outline-none bg-transparent"
                  >
                    <option value="" disabled>Select project</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.customerName}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={openAssignModal}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90"
                >
                  <Users size={18} /> Assign Tasks
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {(() => {
                const p = projects.find(pr => pr.id === workflowProjectId);
                if (!p) return null;
                const steps = getWorkflowSteps(p.workflowType);
                const total = steps.length;
                const completedCount = steps.filter(s => {
                  const ps = p.steps.find(x => x.stepCode === s.code);
                  return ps?.status === StepStatus.YES;
                }).length;

                const progressPct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

                const getUiStatus = (stepCode: string) => {
                  const ps = p.steps.find(s => s.stepCode === stepCode);
                  if (ps?.status === StepStatus.ISSUE) return 'ISSUE' as const;
                  if (ps?.status === StepStatus.YES) return 'COMPLETED' as const;
                  if (p.currentStepCode === stepCode) return 'ONGOING' as const;
                  return 'PENDING' as const;
                };

                const dotClass = (st: 'COMPLETED' | 'ONGOING' | 'PENDING' | 'ISSUE') => {
                  if (st === 'COMPLETED') return 'bg-emerald-500 ring-emerald-500/25';
                  if (st === 'ONGOING') return 'bg-amber-500 ring-amber-500/25';
                  if (st === 'ISSUE') return 'bg-red-500 ring-red-500/25';
                  return 'bg-slate-300 ring-slate-300/25';
                };

                const labelClass = (st: 'COMPLETED' | 'ONGOING' | 'PENDING' | 'ISSUE') => {
                  if (st === 'COMPLETED') return 'text-emerald-700';
                  if (st === 'ONGOING') return 'text-amber-700';
                  if (st === 'ISSUE') return 'text-red-700';
                  return 'text-slate-500';
                };

                return (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div>
                        <div className="text-sm font-black text-slate-900">Workflow Timeline</div>
                        <div className="text-xs text-slate-500 font-semibold">{p.customerName} • {p.workflowType}</div>
                      </div>
                      <div className="flex items-center gap-4 text-[11px] font-bold">
                        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Completed</div>
                        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> In Progress</div>
                        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Pending</div>
                        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Issue</div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${progressPct}%` }} />
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span>{completedCount}/{total} steps completed</span>
                        <span>{progressPct}%</span>
                      </div>
                    </div>

                    <div className="mt-5 overflow-x-auto">
                      <div className="min-w-[900px]">
                        <div className="flex items-center justify-between gap-4">
                          {steps.map((s, idx) => {
                            const st = getUiStatus(s.code);
                            return (
                              <div key={s.code} className="flex-1">
                                <div className="flex items-center">
                                  <div className={`w-9 h-9 rounded-full ring-4 ${dotClass(st)} flex items-center justify-center text-white text-xs font-black`}>{idx + 1}</div>
                                  {idx < steps.length - 1 && (
                                    <div className="flex-1 h-1 mx-3 rounded-full bg-slate-200 overflow-hidden">
                                      <div className={`h-full ${st === 'COMPLETED' ? 'bg-emerald-500' : st === 'ONGOING' ? 'bg-amber-400' : st === 'ISSUE' ? 'bg-red-400' : 'bg-slate-200'}`} style={{ width: st === 'COMPLETED' ? '100%' : st === 'ONGOING' ? '55%' : '0%' }} />
                                    </div>
                                  )}
                                </div>
                                <div className="mt-2">
                                  <div className={`text-xs font-black ${labelClass(st)} truncate`}>{s.name}</div>
                                  <div className="text-[10px] font-bold text-slate-400 truncate">{s.code}</div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
                Default owners come from the workflow. Admin overrides are stored per project and used to route tasks to agents.
              </div>
              {getWorkflowSteps('NON_LOAN').map((step, idx) => (
                <div key={step.code} className="flex items-center gap-6 p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-400 text-xs">{idx + 1}</div>
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-800 text-sm">{step.name}</h4>
                    <p className="text-xs text-slate-400">Owner: <span className="text-indigo-600 font-bold">{step.responsibleRole}</span></p>
                  </div>
                  <div className="flex gap-4 items-center">
                    <span className={`px-2 py-1 rounded text-[10px] font-bold ${step.blockingType === 'RED' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {step.blockingType} BLOCK
                    </span>
                    <button className="p-2 text-slate-300 hover:text-slate-600"><Settings2 size={18} /></button>
                  </div>
                </div>
              ))}
            </div>

            {showAssignTasks && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowAssignTasks(false)} />
                <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">Assign Tasks to Agents</h3>
                    <button onClick={() => setShowAssignTasks(false)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
                  </div>

                  <div className="p-6 space-y-4">
                    {assignSaveError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                        {assignSaveError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Project</label>
                        <select
                          value={assignProjectId}
                          onChange={(e) => {
                            const pid = e.target.value;
                            setAssignProjectId(pid);
                            const p = projects.find(pr => pr.id === pid);
                            setAssignmentsDraft({ ...(p?.stepAssignments || {}) });
                            setBypassApprovedDraft(Boolean(p?.payments?.bypassApproved));
                          }}
                          className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                        >
                          <option value="" disabled>Select a project</option>
                          {projects.map(p => (
                            <option key={p.id} value={p.id}>{p.customerName}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Available Assignees</label>
                        <div className="px-4 py-2 border border-slate-200 rounded-lg bg-slate-50 text-xs text-slate-600">
                          {assigneeOptions.join(' • ')}
                        </div>
                      </div>
                    </div>

                    {(() => {
                      const p = projects.find(pr => pr.id === assignProjectId);
                      if (!p) return null;
                      const steps = getWorkflowSteps(p.workflowType);
                      return (
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          {p.workflowType === 'CASH' && (
                            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                              <div>
                                <p className="text-xs font-bold text-slate-700">Special Approval (Accounts/Management)</p>
                                <p className="text-[11px] text-slate-400">Allows steps blocked by 80% payment to proceed</p>
                              </div>
                              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={bypassApprovedDraft}
                                  onChange={(e) => setBypassApprovedDraft(e.target.checked)}
                                  className="w-4 h-4"
                                />
                                Bypass 80% Gate
                              </label>
                            </div>
                          )}

                          <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest text-[10px]">
                              <tr>
                                <th className="px-4 py-3">Step</th>
                                <th className="px-4 py-3">Gate</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Default Owner</th>
                                <th className="px-4 py-3">Assigned To</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {steps.map(ws => {
                                const current = assignmentsDraft?.[ws.code] || ws.responsibleRole;
                                const ps = p.steps.find(s => s.stepCode === ws.code);
                                return (
                                  <tr key={ws.code} className="hover:bg-slate-50">
                                    <td className="px-4 py-3">
                                      <div className="font-bold text-slate-800">{ws.name}</div>
                                      <div className="text-[10px] text-slate-400 font-bold">{ws.code}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                      <span className={`px-2 py-1 rounded text-[10px] font-bold ${ws.blockingType === 'RED' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                        {ws.blockingType}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3">
                                      <span className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                                        {ps?.status || 'PENDING'}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600 font-bold">{ws.responsibleRole}</td>
                                    <td className="px-4 py-3">
                                      <select
                                        value={current}
                                        onChange={(e) => setAssignmentsDraft(prev => ({ ...(prev || {}), [ws.code]: e.target.value }))}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                                      >
                                        {assigneeOptions.map(o => (
                                          <option key={o} value={o}>{o}</option>
                                        ))}
                                      </select>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}

                    <div className="flex justify-end gap-3 pt-2">
                      <button onClick={() => setShowAssignTasks(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold">Cancel</button>
                      <button onClick={saveAssignments} disabled={assignSaving} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold disabled:opacity-50">Save</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'finance':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-8 rounded-3xl text-white">
                <p className="text-indigo-200 text-sm font-bold uppercase tracking-wider mb-2">Total Subsidy Disbursed</p>
                <h3 className="text-4xl font-bold mb-6 flex items-center gap-2">
                  <IndianRupee size={32} /> 4,52,000
                </h3>
                <div className="flex justify-between border-t border-indigo-500/50 pt-6">
                  <div>
                    <p className="text-[10px] text-indigo-300 font-bold uppercase">Central Share</p>
                    <p className="text-xl font-bold">₹3,20,000</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-indigo-300 font-bold uppercase">State Share</p>
                    <p className="text-xl font-bold">₹1,32,000</p>
                  </div>
                </div>
              </div>
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 mb-1">Financial Controls</h4>
                  <p className="text-xs text-slate-400 mb-6">Master settings for pricing and discounts</p>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-600">Max Sales Discount</span>
                    <span className="px-3 py-1 bg-slate-100 rounded-lg text-sm font-bold">5%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-600">Manager Override Limit</span>
                    <span className="px-3 py-1 bg-slate-100 rounded-lg text-sm font-bold">10%</span>
                  </div>
                  <button className="w-full py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800">Edit Global Pricing</button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'audit':
        return (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Audit Vault</h2>
                <p className="text-sm text-slate-400">Immutable record of all project modifications</p>
              </div>
              <button onClick={() => handleExport('Audit Logs')} className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold hover:bg-slate-50">
                <Download size={18} /> Export CSV
              </button>
            </div>
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex gap-4">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Search by Project ID, Agent or Action..." className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm" />
              </div>
              <button className="p-2 border border-slate-200 rounded-lg bg-white"><Filter size={18} /></button>
            </div>
            <div className="max-h-[500px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 sticky top-0 text-slate-500 font-bold uppercase tracking-widest text-[10px]">
                  <tr>
                    <th className="px-6 py-4">Timestamp</th>
                    <th className="px-6 py-4">User</th>
                    <th className="px-6 py-4">Action</th>
                    <th className="px-6 py-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* Mock logs */}
                  {[...Array(10)].map((_, i) => {
                    const ts = `2024-03-21 14:32:0${i}`;
                    return (
                      <tr key={ts} className="hover:bg-slate-50">
                        <td className="px-6 py-4 text-xs text-slate-400">{ts}</td>
                        <td className="px-6 py-4 font-bold text-slate-700">John Agent</td>
                        <td className="px-6 py-4 text-primary font-bold">Doc Uploaded</td>
                        <td className="px-6 py-4 text-slate-500 italic">Added Registration document for PRJ-001</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'reports':
        return (
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Reports</h2>
                <p className="text-sm text-slate-400">Overall, state-wise and monthly project reporting</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={exportCsv}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800"
                >
                  <Download size={16} /> Export Excel
                </button>
                <button
                  onClick={exportPdf}
                  className="flex items-center gap-2 px-4 py-2 border border-slate-200 bg-white rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Download size={16} /> Export PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Pending</p>
                <p className="text-3xl font-black text-slate-900 mt-2">{reportStats.pending}</p>
                <p className="text-xs text-slate-400 mt-1">No steps completed yet</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Ongoing</p>
                <p className="text-3xl font-black text-slate-900 mt-2">{reportStats.ongoing}</p>
                <p className="text-xs text-slate-400 mt-1">In progress</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Total</p>
                <p className="text-3xl font-black text-slate-900 mt-2">{reportStats.total}</p>
                <p className="text-xs text-slate-400 mt-1">Projects in current report filter</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">Completed</p>
                <p className="text-3xl font-black text-slate-900 mt-2">{reportStats.completed}</p>
                <p className="text-xs text-slate-400 mt-1">All workflow steps complete</p>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-800">Projects</h3>
                  <span className="text-xs text-slate-400 font-bold uppercase">Total: {reportStats.total}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
                  <div className="lg:col-span-1">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">State</label>
                    <select
                      value={reportState}
                      onChange={(e) => setReportState(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-200"
                    >
                      <option value="ALL">All States</option>
                      {reportStates.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-1">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Month</label>
                    <select
                      value={reportMonth}
                      onChange={(e) => setReportMonth(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-200"
                    >
                      <option value="ALL">All Months</option>
                      {reportMonths.map(m => (
                        <option key={m.key} value={m.key}>{m.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-1">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Status</label>
                    <select
                      value={reportStatus}
                      onChange={(e) => setReportStatus(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-200"
                    >
                      <option value="ALL">All Status</option>
                      <option value="PENDING">PENDING</option>
                      <option value="ONGOING">ONGOING</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>

                  <div className="lg:col-span-1">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Current Status</label>
                    <select
                      value={reportCurrentStatus}
                      onChange={(e) => setReportCurrentStatus(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-200"
                    >
                      <option value="ALL">All</option>
                      {reportCurrentStatuses.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-1">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Start Date</label>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">End Date</label>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest text-[10px]">
                    <tr>
                      <th className="px-6 py-4">Project</th>
                      <th className="px-6 py-4">State</th>
                      <th className="px-6 py-4">Workflow</th>
                      <th className="px-6 py-4">Current Status</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Start Date</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredReportRows.map(r => (
                      <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-800">{r.customerName}</div>
                          <div className="text-[10px] text-slate-400 font-bold uppercase">{r.id} • {r.city}</div>
                        </td>
                        <td className="px-6 py-4 text-slate-600 font-medium">{r.state}</td>
                        <td className="px-6 py-4">
                          <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded font-bold">{r.workflowType}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded font-bold">{r.currentStepCode}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${r.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                            r.status === 'ONGOING' ? 'bg-amber-100 text-amber-700' :
                              'bg-slate-100 text-slate-600'
                            }`}>{r.status}</span>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500">{r.startDate.toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => onSelectProject(r.id)} className="text-slate-400 hover:text-indigo-600"><ChevronRight size={18} /></button>
                        </td>
                      </tr>
                    ))}
                    {filteredReportRows.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-16 text-center text-slate-400">
                          No projects match the selected filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      default:
        return <div>Module Under Development</div>;
    }
  };

  return (
    <div className="animate-in fade-in duration-500">
      {renderContent()}

      {showEditStreetLight && streetLightEditRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowEditStreetLight(false); setStreetLightEditRow(null); }} />
          <div className="relative w-full max-w-2xl bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
            <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50/80 to-white/70 flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-slate-900">Edit Street Light</div>
                <div className="text-xs text-slate-500 font-semibold">ID: {String((streetLightEditRow as any)?.id ?? '—')}</div>
              </div>
              <button onClick={() => { setShowEditStreetLight(false); setStreetLightEditRow(null); }} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
            </div>

            <div className="p-6 space-y-4">
              {streetLightError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                  {streetLightError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {streetLightsColumns.map(col => (
                  <div key={col}>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{String(col).replaceAll('_', ' ').replaceAll('-', ' ')}</label>
                    <input
                      value={streetLightDraft?.[col] ?? ''}
                      onChange={(e) => setStreetLightDraft(prev => ({ ...(prev || {}), [col]: e.target.value }))}
                      className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 pt-0 flex justify-end gap-3">
              <button
                onClick={() => { setShowEditStreetLight(false); setStreetLightEditRow(null); }}
                className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                disabled={streetLightLoading}
              >
                Cancel
              </button>
              <button
                onClick={saveStreetLightRow}
                disabled={streetLightLoading}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl text-sm font-black shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditStructurePrice && (structureEditRow || selectedStructureRow) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowEditStructurePrice(false); setStructureEditRow(null); }} />
          <div className="relative w-full max-w-lg bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
            <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50/80 to-white/70 flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-slate-900">Edit Structure Price</div>
                <div className="text-xs text-slate-500 font-semibold">{structureLabel(structureEditRow || selectedStructureRow)}</div>
              </div>
              <button onClick={() => { setShowEditStructurePrice(false); setStructureEditRow(null); }} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
            </div>

            <div className="p-6 space-y-4">
              {structuresError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                  {structuresError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">System Type</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI'] as const).map(t => (
                    <label key={t} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200/80 bg-white/60 text-sm font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={structureSystemTypesDraft.includes(t)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setStructureSystemTypesDraft(prev => {
                            const curr = Array.isArray(prev) ? prev : [];
                            if (checked) return curr.includes(t) ? curr : [...curr, t];
                            return curr.filter(x => x !== t);
                          });
                        }}
                      />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Price (₹)</label>
                <input
                  type="number"
                  value={structurePriceDraft}
                  onChange={(e) => setStructurePriceDraft(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Enter price"
                />
              </div>
            </div>

            <div className="p-6 pt-0 flex justify-end gap-3">
              <button
                onClick={() => { setShowEditStructurePrice(false); setStructureEditRow(null); }}
                className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                disabled={structuresLoading}
              >
                Cancel
              </button>
              <button
                onClick={saveStructurePrice}
                disabled={structuresLoading}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl text-sm font-black shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditMiscCharge && miscChargeEditRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowEditMiscCharge(false); setMiscChargeEditRow(null); }} />
          <div className="relative w-full max-w-2xl max-h-[90vh] bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50/80 to-white/70 flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-slate-900">Edit Miscellaneous Charge</div>
                <div className="text-xs text-slate-500 font-semibold">KW: {String((miscChargeEditRow as any)?.min_kw ?? '')} - {String((miscChargeEditRow as any)?.max_kw ?? '')}</div>
              </div>
              <button onClick={() => { setShowEditMiscCharge(false); setMiscChargeEditRow(null); }} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
              {miscChargesError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                  {miscChargesError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">System Type</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['ON_GRID', 'OFF_GRID', 'HYBRID', 'ATTA_CHAKKI'] as const).map(t => (
                    <label key={t} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200/80 bg-white/60 text-sm font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={miscChargeSystemTypesDraft.includes(t)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setMiscChargeSystemTypesDraft(prev => {
                            const curr = Array.isArray(prev) ? prev : [];
                            if (checked) return curr.includes(t) ? curr : [...curr, t];
                            return curr.filter(x => x !== t);
                          });
                        }}
                      />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Price</label>
                <input
                  type="number"
                  value={miscChargePriceDraft}
                  onChange={(e) => setMiscChargePriceDraft(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="p-6 pt-0 flex justify-end gap-3 shrink-0">
              <button
                onClick={() => { setShowEditMiscCharge(false); setMiscChargeEditRow(null); }}
                className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                disabled={miscChargesLoading}
              >
                Cancel
              </button>
              <button
                onClick={saveMiscCharge}
                disabled={miscChargesLoading}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl text-sm font-black shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditWaterHeater && waterHeaterEditRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => { setShowEditWaterHeater(false); setWaterHeaterEditRow(null); }} />
          <div className="relative w-full max-w-2xl bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
            <div className="p-6 border-b border-slate-200/70 bg-gradient-to-r from-indigo-50/80 to-white/70 flex items-center justify-between">
              <div>
                <div className="text-sm font-black text-slate-900">Edit Water Heater</div>
                <div className="text-xs text-slate-500 font-semibold">ID: {String((waterHeaterEditRow as any)?.id ?? '—')}</div>
              </div>
              <button onClick={() => { setShowEditWaterHeater(false); setWaterHeaterEditRow(null); }} className="text-slate-500 hover:text-slate-800 font-black transition-colors">✕</button>
            </div>

            <div className="p-6 space-y-4 max-h-[72vh] overflow-auto">
              {waterHeaterError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-bold">
                  {waterHeaterError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {waterHeatersColumns.map((col) => (
                  <div key={col}>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      {String(col).replaceAll('_', ' ').replaceAll('-', ' ')}
                    </label>
                    <input
                      value={waterHeaterDraft?.[col] ?? ''}
                      onChange={(e) => setWaterHeaterDraft(prev => ({ ...(prev || {}), [col]: e.target.value }))}
                      className="w-full px-4 py-2 border border-slate-200/80 rounded-xl bg-white/70 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 pt-0 flex justify-end gap-3">
              <button
                onClick={() => { setShowEditWaterHeater(false); setWaterHeaterEditRow(null); }}
                className="px-4 py-2 border border-slate-200/80 rounded-xl text-sm font-black text-slate-700 hover:bg-white transition-colors"
                disabled={waterHeaterLoading}
              >
                Cancel
              </button>
              <button
                onClick={saveWaterHeaterRow}
                disabled={waterHeaterLoading}
                className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl text-sm font-black shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
