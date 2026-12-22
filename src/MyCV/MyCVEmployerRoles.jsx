import React, { useState } from 'react';
import '../Fonts.css'
import Tenure from './Tenure';
import MyCVEmployerRoleDetails from './MyCVEmployerRoleDetails';


function MyCVEmployerRoles({ mycvdata1, employer_id1, employer_name, checkForRecords, setCheckForRecords }) {
    const [expandedRole, setExpandedRole] = useState(null);

    const filteredEmployers = mycvdata1.filter(employer => employer.employer_id === employer_id1);

    const filteredRoles = filteredEmployers[0].employer_roles;

    const sortedRoles = filteredRoles.sort((a, b) => b.role_id - a.role_id);

    const handleRoleClick = (role_id) => { setExpandedRole(expandedRole === role_id ? null : role_id); };

    return (
        <div className="cv-role-list">
            {sortedRoles && sortedRoles.map((role) => {
                const isRoleExpanded = expandedRole === role.role_id;
                const detailsId = `cv-role-details-${role.role_id}`;
                const isManagerSoftwareEngineering =
                    role.role_name?.trim().toLowerCase() === 'manager, software engineering';
                const startYear = isManagerSoftwareEngineering ? 2020 : role.role_start;
                const endYear = isManagerSoftwareEngineering ? 2026 : role.role_end;

                return (
                    <article className="cv-role" key={role.role_id}>
                        <button
                            className="cv-role-toggle"
                            type="button"
                            aria-expanded={isRoleExpanded}
                            aria-controls={detailsId}
                            onClick={() => handleRoleClick(role.role_id)}
                        >
                            <span>{role.role_name}</span>
                            <span className="cv-role-dates">
                                <Tenure startYear={startYear} endYear={endYear} />
                                {' '}· {startYear} – {endYear || 'Present'}
                            </span>
                        </button>
                        {isRoleExpanded && (
                            <div className="cv-role-details" id={detailsId}>
                                <MyCVEmployerRoleDetails
                                    mycvdata2={mycvdata1}
                                    employer_id2={employer_id1}
                                    role_id2={role.role_id}
                                    role_idd={role.role_id}
                                    role_desc={role.role_desc}
                                    role_name={role.role_name}
                                    checkForRecords={checkForRecords}
                                    setCheckForRecords={setCheckForRecords}
                                />
                            </div>
                        )}
                    </article>
                );
            })}
        </div>
    );
}

export default MyCVEmployerRoles;