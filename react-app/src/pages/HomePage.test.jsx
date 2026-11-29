import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomePage from './HomePage.jsx';

vi.mock('../components/Hero.jsx', () => ({ default: () => <div>Hero</div> }));
vi.mock('../components/AlbumCard.jsx', () => ({ default: ({ album }) => <div>{album.title}</div> }));
vi.mock('../components/ProjectCard.jsx', () => ({ default: ({ project }) => <div data-testid="project-card">{project.title}</div> }));
vi.mock('../hooks/useHomeContent.js', () => ({ useHomeContent: () => ({
  albums: [], loading:false, error:'', projects:[
    { id:'p-9',title:'Nine',number:9,featured:true },
    { id:'p-3',title:'Three',number:3,featured:true },
    { id:'p-1',title:'One',number:1,featured:true },
    { id:'p-2',title:'Not featured',number:2,featured:false }
  ]
}) }));

describe('Homepage featured slots', () => {
  it('shows only two featured projects and places lower numbers on the left', () => {
    render(<HomePage />);
    expect(screen.getAllByTestId('project-card').map((card) => card.textContent)).toEqual(['One','Three']);
    expect(screen.queryByText('Nine')).not.toBeInTheDocument();
    expect(screen.queryByText('Not featured')).not.toBeInTheDocument();
  });
});
