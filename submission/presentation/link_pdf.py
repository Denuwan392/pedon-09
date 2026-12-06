"""Preserve live demonstration hyperlinks in the exported presentation PDF."""
import json
import sys
from pathlib import Path
from pypdf import PdfReader, PdfWriter
from pypdf.annotations import Link

source=Path(sys.argv[1])
evidence=json.loads((Path(__file__).parent/'evidence.json').read_text())
reader=PdfReader(source)
writer=PdfWriter()
writer.clone_document_from_reader(reader)
page=reader.pages[7]
sx=float(page.mediabox.width)/1280
sy=float(page.mediabox.height)/720
links=[(566,33,evidence['api']+'/docs'),(607,30,'https://github.com/Denuwan392/pedon-09')]
if evidence.get('frontend_url'):
    links.append((644,24,evidence['frontend_url']))
for y,height,url in links:
    rect=(64*sx,(720-y-height)*sy,1214*sx,(720-y)*sy)
    writer.add_annotation(page_number=7,annotation=Link(rect=rect,url=url))
with source.open('wb') as stream:
    writer.write(stream)
