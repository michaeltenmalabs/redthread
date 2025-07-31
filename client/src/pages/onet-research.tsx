import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Search, 
  Database, 
  ChevronLeft, 
  ChevronRight, 
  ArrowUpDown,
  Filter,
  Download,
  Upload,
  RefreshCw
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface TableInfo {
  table_name: string;
  row_count: number;
  columns: string[];
  description?: string;
}

interface QueryResult {
  columns: string[];
  rows: any[][];
  total_count: number;
}

export default function ONetResearch() {
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortColumn, setSortColumn] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [filterColumn, setFilterColumn] = useState<string>('');
  const [filterValue, setFilterValue] = useState<string>('');

  // Get database tables
  const { data: tables = [], isLoading: tablesLoading, refetch: refetchTables } = useQuery<TableInfo[]>({
    queryKey: ['/api/onet-research/tables'],
  });

  // Get table data
  const { data: tableData, isLoading: dataLoading } = useQuery<QueryResult>({
    queryKey: ['/api/onet-research/data', selectedTable, {
      page: currentPage,
      pageSize,
      search: searchQuery,
      sortColumn,
      sortDirection,
      filterColumn,
      filterValue
    }],
    enabled: !!selectedTable,
  });

  // Import database mutation
  const importMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/onet-research/import'),
    onSuccess: () => {
      toast({
        title: "Import Started",
        description: "O*NET database import has been initiated. This may take several minutes.",
      });
      refetchTables();
    },
    onError: (error: any) => {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import O*NET database",
        variant: "destructive",
      });
    },
  });

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const handleFilter = () => {
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterColumn('');
    setFilterValue('');
    setSortColumn('');
    setSortDirection('asc');
    setCurrentPage(1);
  };

  const totalPages = tableData ? Math.ceil(tableData.total_count / pageSize) : 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">O*NET Research Database</h1>
          <p className="text-muted-foreground">
            Explore and analyze the complete O*NET® 29.3 Database with advanced search and filtering
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => importMutation.mutate()}
            disabled={importMutation.isPending}
            variant="outline"
            className="flex items-center gap-2"
          >
            {importMutation.isPending ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Import Database
          </Button>
          <Button
            onClick={() => refetchTables()}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <Tabs defaultValue="browser" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="browser" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Data Browser
          </TabsTrigger>
          <TabsTrigger value="tables" className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            Table Overview
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* Data Browser Tab */}
        <TabsContent value="browser">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Table Selection Sidebar */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-lg">Database Tables</CardTitle>
                <CardDescription>
                  Select a table to browse its data
                </CardDescription>
              </CardHeader>
              <CardContent>
                {tablesLoading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="h-8 bg-muted rounded animate-pulse" />
                    ))}
                  </div>
                ) : tables.length > 0 ? (
                  <div className="space-y-2">
                    {tables.map((table) => (
                      <Button
                        key={table.table_name}
                        variant={selectedTable === table.table_name ? "default" : "ghost"}
                        className="w-full justify-start text-left h-auto p-3"
                        onClick={() => {
                          setSelectedTable(table.table_name);
                          setCurrentPage(1);
                          clearFilters();
                        }}
                      >
                        <div className="flex flex-col items-start gap-1">
                          <div className="font-medium">{table.table_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {table.row_count?.toLocaleString()} rows
                          </div>
                        </div>
                      </Button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No tables found</p>
                    <p className="text-xs">Click "Import Database" to load O*NET data</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Data Display */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {selectedTable || "Select a Table"}
                      {tableData && (
                        <Badge variant="outline">
                          {tableData.total_count.toLocaleString()} total records
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription>
                      {selectedTable ? "Browse and filter table data" : "Choose a table from the sidebar to view its contents"}
                    </CardDescription>
                  </div>
                </div>

                {/* Search and Filter Controls */}
                {selectedTable && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
                    <div className="md:col-span-2">
                      <Input
                        placeholder="Search all columns..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && setCurrentPage(1)}
                      />
                    </div>
                    <Select value={filterColumn} onValueChange={setFilterColumn}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filter column" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All columns</SelectItem>
                        {tableData?.columns.map((column) => (
                          <SelectItem key={column} value={column}>
                            {column}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Filter value..."
                        value={filterValue}
                        onChange={(e) => setFilterValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleFilter()}
                      />
                      <Button size="sm" onClick={clearFilters} variant="outline">
                        Clear
                      </Button>
                    </div>
                  </div>
                )}
              </CardHeader>

              <CardContent>
                {!selectedTable ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Search className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Select a Table to Browse</h3>
                    <p>Choose any table from the sidebar to explore its data with advanced filtering and sorting.</p>
                  </div>
                ) : dataLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                    <p>Loading table data...</p>
                  </div>
                ) : tableData && tableData.rows.length > 0 ? (
                  <div className="space-y-4">
                    {/* Data Table */}
                    <div className="border rounded-lg overflow-hidden">
                      <div className="overflow-x-auto max-h-96">
                        <Table>
                          <TableHeader className="sticky top-0 bg-background">
                            <TableRow>
                              {tableData.columns.map((column) => (
                                <TableHead 
                                  key={column}
                                  className="cursor-pointer hover:bg-muted/50"
                                  onClick={() => handleSort(column)}
                                >
                                  <div className="flex items-center gap-2">
                                    {column}
                                    <ArrowUpDown className="h-4 w-4" />
                                    {sortColumn === column && (
                                      <Badge variant="outline" className="text-xs">
                                        {sortDirection}
                                      </Badge>
                                    )}
                                  </div>
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {tableData.rows.map((row, index) => (
                              <TableRow key={index}>
                                {row.map((cell, cellIndex) => (
                                  <TableCell key={cellIndex} className="max-w-xs truncate">
                                    {cell !== null && cell !== undefined ? String(cell) : (
                                      <span className="text-muted-foreground italic">null</span>
                                    )}
                                  </TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>

                    {/* Pagination */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          Showing {((currentPage - 1) * pageSize) + 1}-{Math.min(currentPage * pageSize, tableData.total_count)} of {tableData.total_count.toLocaleString()}
                        </span>
                        <Select value={pageSize.toString()} onValueChange={(value) => {
                          setPageSize(parseInt(value));
                          setCurrentPage(1);
                        }}>
                          <SelectTrigger className="w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="10">10</SelectItem>
                            <SelectItem value="25">25</SelectItem>
                            <SelectItem value="50">50</SelectItem>
                            <SelectItem value="100">100</SelectItem>
                          </SelectContent>
                        </Select>
                        <span className="text-sm text-muted-foreground">per page</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Previous
                        </Button>
                        
                        <div className="flex items-center gap-1">
                          {[...Array(Math.min(5, totalPages))].map((_, i) => {
                            const pageNum = Math.max(1, currentPage - 2) + i;
                            if (pageNum > totalPages) return null;
                            
                            return (
                              <Button
                                key={pageNum}
                                variant={currentPage === pageNum ? "default" : "outline"}
                                size="sm"
                                onClick={() => setCurrentPage(pageNum)}
                                className="w-8 h-8 p-0"
                              >
                                {pageNum}
                              </Button>
                            );
                          })}
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No data found for current filters</p>
                    <Button onClick={clearFilters} variant="outline" className="mt-2">
                      Clear Filters
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Table Overview Tab */}
        <TabsContent value="tables">
          <Card>
            <CardHeader>
              <CardTitle>Database Schema Overview</CardTitle>
              <CardDescription>
                Summary of all tables in the O*NET database
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tablesLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="h-32 bg-muted rounded animate-pulse" />
                  ))}
                </div>
              ) : tables.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {tables.map((table) => (
                    <Card key={table.table_name} className="cursor-pointer hover:shadow-md transition-shadow"
                          onClick={() => setSelectedTable(table.table_name)}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">{table.table_name}</h4>
                          <Badge variant="outline">{table.row_count?.toLocaleString()}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">
                          {table.description || "Database table with structured O*NET data"}
                        </p>
                        <div className="text-xs text-muted-foreground">
                          {table.columns.length} columns: {table.columns.slice(0, 3).join(', ')}
                          {table.columns.length > 3 && '...'}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Database className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-semibold mb-2">No Database Tables Found</h3>
                  <p>Import the O*NET database to begin exploring occupational data.</p>
                  <Button onClick={() => importMutation.mutate()} className="mt-4">
                    Import O*NET Database
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics">
          <Card>
            <CardHeader>
              <CardTitle>Database Analytics</CardTitle>
              <CardDescription>
                Statistical insights and data quality metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <Filter className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">Analytics Coming Soon</h3>
                <p>Advanced analytics and data visualization features will be available here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}