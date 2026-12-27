import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { TaskContext } from '../Contexts';
import TaskOverview from './TaskOverview';

jest.mock('./Task', () => ({ taskname, nameSuffix }) => <span>{taskname}{nameSuffix}</span>);
jest.mock('./TaskCreate', () => () => null);
jest.mock('../MouseoverPopover', () => ({ see }) => <div>{see}</div>);

test('opens the editor for the selected task', () => {
  const tasks = [
    { id: 12, asms: 188118, taskstatus: 'START', taskname: 'First task' },
    { id: 34, asms: 188118, taskstatus: 'START', taskname: 'Second task' },
  ];
  function EditPage() {
    const { task_id } = useParams();
    return <div>Editing task {task_id}</div>;
  }

  render(
    <MemoryRouter initialEntries={['/taskmanage']}>
      <TaskContext.Provider value={tasks}>
        <Routes>
          <Route path="/taskmanage" element={<TaskOverview loading={false} />} />
          <Route path="/taskedit/:task_id" element={<EditPage />} />
        </Routes>
      </TaskContext.Provider>
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: 'Project status' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'BesterDev User Stories' })).toBeInTheDocument();

  const projectPanel = screen.getByRole('heading', { name: 'Project status' }).closest('section');
  const selectedPanel = screen.getByRole('heading', { name: 'BesterDev User Stories' }).closest('section');
  const metrics = screen.getByLabelText('Task counts');

  expect(projectPanel.closest('.task-status-row')).toContainElement(metrics);
  expect(projectPanel.compareDocumentPosition(selectedPanel)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING
  );

  expect(screen.getByRole('link', { name: 'Open task editor for First task' })).toHaveAttribute('href', '/taskedit/12');
  fireEvent.click(screen.getByRole('link', { name: 'Open task editor for Second task' }));
  expect(screen.getByText('Editing task 34')).toBeInTheDocument();
});

test('shows the newest task first', () => {
  const tasks = [
    { id: 12, asms: 188118, taskstatus: 'START', taskname: 'Earlier task', taskcreatedate: '2025-01-01' },
    { id: 34, asms: 188118, taskstatus: 'START', taskname: 'Recent task', taskcreatedate: '2025-02-01' },
  ];

  render(
    <MemoryRouter>
      <TaskContext.Provider value={tasks}>
        <TaskOverview loading={false} />
      </TaskContext.Provider>
    </MemoryRouter>
  );

  const displayedTasks = screen.getAllByText(/Earlier task|Recent task/);
  expect(displayedTasks.map((task) => task.textContent.replace('Open task editor', ''))).toEqual([
    'Recent task',
    'Earlier task',
  ]);
});
