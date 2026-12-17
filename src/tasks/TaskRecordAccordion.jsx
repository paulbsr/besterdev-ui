import { useState } from "react";
import { getStatusByColourTaskText } from "../getStatusByColourTaskText";
import { Tooltip } from "@mui/material";
import { BsArrowCounterclockwise, BsPencil } from "react-icons/bs"; //revert
import { GiCheckMark } from "react-icons/gi"; //Commit
import { toast } from 'react-toastify';
import { BiSolidMessageRoundedAdd } from "react-icons/bi";
import OAuth2APIClient from '../oauth2/OAuth2APIClient';
import useRecordEditPermission from '../iam/useRecordEditPermission';
import TaskRecordCreate from "./TaskRecordCreate";
import TaskRecordStatusByColourLong from "./TaskRecordStatusByColourLong";
import { compareTaskDatesDescending } from "./taskDate";
import "../Fonts.css";


function TaskRecordAccordion({
    project_handle,
    asms_number,
    parentid,
    parenttask,
    checkForRecords,
    setCheckForRecords,
    taskstatus,
}

) {

    const canEditRecords = useRecordEditPermission();
    const [isExpanded, setExpanded] = useState(false);
    const [editing, setEditing] = useState(false);
    const [taskrecord, setTaskrecord] = useState(null);
    const date = new Date();

    const toggleAccordion = () => {
        setExpanded(!isExpanded);
    };

    const orderedTasks = parenttask.filter((task, key) => {
        return task.id === parentid;
    });

    const taskRecords = [...orderedTasks[0].tasks].sort(
        (a, b) =>
            compareTaskDatesDescending(a.date, b.date) || b.childid - a.childid
    );



    const handleEdit = (id, childrecord) => {
        setEditing(id);
        setTaskrecord(childrecord);
    };

    const onEditCancel = () => {
        setEditing(false);
        setTaskrecord(null);
    };

    const onEditSave = async (childid) => {
        const updatedTaskRecord =
        {
            childrecord: taskrecord,
        };

        const response = await OAuth2APIClient.put(`https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/taskrecords/update/${childid}`, updatedTaskRecord)
        // const response = await OAuth2APIClient.put(`http://localhost:8000/api/v1/taskrecords/update/${childid}`, updatedTaskRecord)
        if (response.status === 202) {
            setCheckForRecords(!checkForRecords);
            toast.success(`Task Record updated.`);
        }
        else {
            toast.error('Task Record not updated.');
        }
    };
    function editableTaskRecord(
        childid,
        childrecord,
        parentid,
        status,
        date,
        asms,
        handle,
        future,
        checkForRecords,
        setCheckForRecords
    ) {
        return (
            <div>
                <div style={{ display: "flex" }}>
                    <div style={{ display: "flex", float: "right" }}>
                        <>
                            {canEditRecords && editing === childid ? (
                                <>
                                    <Tooltip title="Commit" placement="top-end">
                                        <div onClick={() => onEditSave(childid)}>
                                            <GiCheckMark style={{ color: "C0C0C0", fontSize: "15px", cursor: 'pointer' }} />
                                        </div>
                                    </Tooltip>
                                    &nbsp;&nbsp;
                                    <Tooltip title="Revert" placement="top-end">
                                        <div onClick={() => onEditCancel()}>
                                            <BsArrowCounterclockwise style={{ color: "C0C0C0", fontSize: "17px", cursor: 'pointer' }} />
                                        </div>
                                    </Tooltip>
                                    &nbsp;&nbsp;
                                </>
                            ) : canEditRecords && status !== "DONE" ? (
                                <Tooltip title={`Edit Task Record: ${childid}`} placement="top-end">
                                    <div onClick={() => { handleEdit(childid, childrecord); }}>
                                        <BsPencil style={{ color: "#C0C0C0", fontSize: "10px", cursor: 'pointer' }} />
                                    </div>
                                </Tooltip>
                            ) : null}
                        </>
                    </div>
                    <div className="task-record-content">
                        {canEditRecords && editing === childid ? (
                            <textarea
                                // cols="150"
                                // variant="outlined"
                                defaultValue={taskrecord}
                                // rows={3}
                                onChange={(e) => setTaskrecord(e.target.value)}
                                style={{
                                    width: 1000,
                                    height: "80px",
                                    marginBottom: "15px",
                                    marginTop: "5px",
                                    display: "flex",
                                    border: "1px dotted grey"
                                }}
                            ></textarea>
                        ) : (
                            <div>
                                <TaskRecordStatusByColourLong
                                    childid={childid}
                                    childrecord={childrecord}
                                    parentid={parentid}
                                    status={status}
                                    date={date}
                                    asms={asms}
                                    handle={handle}
                                    future={future}
                                    checkForRecords={checkForRecords}
                                    setCheckForRecords={setCheckForRecords}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }
    if (taskRecords.length > 0) {
        if (taskRecords[0].status === "DONE") {
            return (
                <div>
                    <TaskRecordStatusByColourLong
                        childid={taskRecords[0].childid}
                        childrecord={taskRecords[0].childrecord}
                        parentid={taskRecords[0].parentid}
                        status={taskRecords[0].status}
                        date={taskRecords[0].date}
                        asms={taskRecords[0].asms}
                        handle={taskRecords[0].handle}
                        future={taskRecords[0].future}
                        checkForRecords={taskRecords[0].checkForRecords}
                        setCheckForRecords={taskRecords[0].setCheckForRecords}
                    />
                    <div>
                        {taskRecords
                            .slice(1)
                            .map(
                                ({
                                    childid,
                                    childrecord,
                                    parentid,
                                    date,
                                    asms,
                                    handle,
                                    future,
                                }) => (
                                    <TaskRecordStatusByColourLong
                                        childid={childid}
                                        childrecord={childrecord}
                                        parentid={parentid}
                                        status={"ARCHIVE"}
                                        date={date}
                                        asms={asms}
                                        handle={handle}
                                        future={future}
                                        checkForRecords={checkForRecords}
                                        setCheckForRecords={setCheckForRecords}
                                    />
                                )
                            )}
                    </div>
                </div>
            );
        }
    }
    return (
        <div>
            <div style={{ color: getStatusByColourTaskText(taskstatus) }} onClick={toggleAccordion}>
                <u>STATUS</u>:&nbsp;
                <Tooltip title="Dit werk nie hier nie sonder 'n div" placement="top-end">
                    <BiSolidMessageRoundedAdd style={{ color: "#C0C0C0", fontSize: "20px", cursor: "pointer"}} />
                </Tooltip>
            </div>
            {isExpanded && (
                <div>
                    <TaskRecordCreate
                        project_handle={project_handle}
                        asms_number={asms_number}
                        parentid={parentid}
                        checkForRecords={checkForRecords}
                        setCheckForRecords={setCheckForRecords}
                    />
                </div>
            )}
            <div className="Verdana">
                {taskRecords.map(
                    ({
                        childid,
                        childrecord,
                        parentid,
                        status,
                        date,
                        asms,
                        handle,
                        future,
                    }) =>
                        editableTaskRecord(
                            childid,
                            childrecord,
                            parentid,
                            status,
                            date,
                            asms,
                            handle,
                            future,
                            checkForRecords,
                            setCheckForRecords
                        )
                )}
            </div>
        </div>
    );
}
export default TaskRecordAccordion;