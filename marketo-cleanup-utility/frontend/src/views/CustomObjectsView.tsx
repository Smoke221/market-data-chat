import { useState, useEffect } from 'react';
import axios from 'axios';
import { AppState } from '../types';

interface CustomObjectsViewProps {
  state: AppState;
  setState: (state: AppState) => void;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
  setLoading: (loading: boolean) => void;
  setLoadingText: (text: string) => void;
}

interface CustomObject {
    name: string;
    displayName: string;
    description?: string;
}

interface CustomObjectField {
    name: string;
    displayName: string;
    dataType: string;
    updateable: boolean;
}

interface CustomObjectDescribe {
    name: string;
    displayName: string;
    description: string;
    createdAt: string;
    updatedAt: string;
    idField: string;
    dedupeFields: string[];
    searchableFields: string[][];
    fields: CustomObjectField[];
    relationships: any[];
}

export default function CustomObjectsView({
  showToast,
  setLoading,
  setLoadingText,
}: CustomObjectsViewProps) {
    const [objects, setObjects] = useState<CustomObject[]>([]);
    const [selectedObject, setSelectedObject] = useState<string>('');
    const [objectDescribe, setObjectDescribe] = useState<CustomObjectDescribe | null>(null);
    
    // Query State
    const [selectedFilterField, setSelectedFilterField] = useState<string>('');
    const [filterValue, setFilterValue] = useState<string>('');
    const [queryResults, setQueryResults] = useState<any[]>([]);
    const [hasSearched, setHasSearched] = useState(false);

    useEffect(() => {
        fetchCustomObjects();
    }, []);

    useEffect(() => {
        if (selectedObject) {
            fetchObjectDescribe(selectedObject);
        } else {
            setObjectDescribe(null);
            setQueryResults([]);
            setHasSearched(false);
        }
    }, [selectedObject]);

    const fetchCustomObjects = async () => {
        try {
            setLoading(true);
            setLoadingText('Fetching custom objects...');
            const response = await axios.get('http://localhost:3001/api/data-dictionary/custom-objects');
            setObjects(response.data.data || []);
        } catch (err) {
            console.error('Failed to fetch objects', err);
            showToast('Failed to load custom objects list.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchObjectDescribe = async (objectName: string) => {
        setLoading(true);
        setLoadingText(`Loading schema for ${objectName}...`);
        setQueryResults([]);
        setHasSearched(false);
        setFilterValue('');
        setSelectedFilterField('');
        
        try {
            const response = await axios.get(`http://localhost:3001/api/custom-objects/${objectName}/describe`);
            const desc = response.data.result;
            setObjectDescribe(desc);
            
            if (desc) {
                const possibleFilters = getFilterableFields(desc);
                if (possibleFilters.length > 0) {
                    setSelectedFilterField(possibleFilters[0]);
                }
            }
        } catch (err: any) {
            console.error('Failed to fetch describe', err);
            showToast(err.response?.data?.error || 'Failed to fetch object details.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedObject || !selectedFilterField || !filterValue) return;

        setLoading(true);
        setLoadingText('Querying records...');
        setHasSearched(true);
        
        try {
            const values = filterValue.split(',').map(v => v.trim()).filter(v => v);
            
            const response = await axios.post(`http://localhost:3001/api/custom-objects/${selectedObject}/query`, {
                filterType: selectedFilterField,
                filterValues: values
            });
            
            const results = response.data.result || [];
            if (results.length === 0) {
                 showToast('No records found matching criteria.', 'info');
            } else {
                 showToast(`Found ${results.length} records.`, 'success');
            }
            setQueryResults(results);
        } catch (err: any) {
            console.error('Query failed', err);
            showToast(err.response?.data?.error || 'Query failed. Please check your filter values.', 'error');
            setQueryResults([]);
        } finally {
            setLoading(false);
        }
    };

    const getFilterableFields = (desc: CustomObjectDescribe): string[] => {
        const fields = new Set<string>();
        if (desc.dedupeFields) desc.dedupeFields.forEach(f => fields.add(f));
        if (desc.searchableFields) {
            desc.searchableFields.forEach(group => {
                group.forEach(f => fields.add(f));
            });
        }
        return Array.from(fields);
    };
    
    const getFieldDisplayName = (apiName: string): string => {
        if (!objectDescribe) return apiName;
        const field = objectDescribe.fields.find(f => f.name === apiName);
        return field ? `${field.displayName} (${apiName})` : apiName;
    };

    return (
        <div className="view">
            <div className="view-header">
                <div>
                    <h1>Custom Object Inspector</h1>
                    <p>Query and inspect Custom Object records</p>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <h2>Query Builder</h2>
                </div>
                <div style={{ padding: '20px' }}>
                    <form onSubmit={handleSearch} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', alignItems: 'end' }}>
                        <div className="form-group">
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Select Object</label>
                            <select 
                                className="form-control"
                                style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ddd' }}
                                value={selectedObject} 
                                onChange={(e) => setSelectedObject(e.target.value)}
                            >
                                <option value="">-- Choose Custom Object --</option>
                                {objects.map(obj => (
                                    <option key={obj.name} value={obj.name}>
                                        {obj.displayName} ({obj.name})
                                    </option>
                                ))}
                            </select>
                        </div>
                        
                        {selectedObject && (
                            <>
                                <div className="form-group">
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Filter By Field</label>
                                    <select 
                                        className="form-control"
                                        style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ddd' }}
                                        value={selectedFilterField} 
                                        onChange={(e) => setSelectedFilterField(e.target.value)}
                                        disabled={!objectDescribe}
                                    >
                                        {objectDescribe && getFilterableFields(objectDescribe).map(field => (
                                            <option key={field} value={field}>
                                                {getFieldDisplayName(field)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group" style={{ flexGrow: 2 }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Value(s)</label>
                                    <input 
                                        type="text" 
                                        style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ddd' }}
                                        placeholder="e.g. 12345, ABC-99 (Comma separate for multiple)" 
                                        value={filterValue}
                                        onChange={(e) => setFilterValue(e.target.value)}
                                        disabled={!selectedFilterField}
                                    />
                                </div>
                                <div className="form-group">
                                    <button 
                                        type="submit" 
                                        className="btn-primary"
                                        style={{ width: '100%', padding: '10px 20px' }}
                                        disabled={!selectedObject || !selectedFilterField || !filterValue}
                                    >
                                        Run Query
                                    </button>
                                </div>
                            </>
                        )}
                    </form>
                </div>
            </div>

            {hasSearched && (
                <div className="card" style={{ marginTop: '24px' }}>
                    <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h2>Results</h2>
                        <span style={{ padding: '4px 12px', background: '#e0f2fe', color: '#0369a1', borderRadius: '16px', fontSize: '14px' }}>
                            {queryResults.length} records found
                        </span>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        {queryResults.length === 0 ? (
                            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>
                                <h4>No records found</h4>
                                <p>Try checking the value or selecting a different field.</p>
                            </div>
                        ) : (
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                        {Object.keys(queryResults[0]).map(key => (
                                            <th key={key} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, fontSize: '14px', color: '#475569' }}>
                                                {key}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {queryResults.map((record, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                            {Object.values(record).map((val: any, vIdx) => (
                                                <td key={vIdx} style={{ padding: '12px 16px', fontSize: '14px', color: '#334155' }}>
                                                    {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
